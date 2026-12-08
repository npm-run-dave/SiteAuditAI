import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAuditSchema } from "@/lib/validation/schemas";
import { runSeoAudit, AuditFetchError } from "@/lib/seo/audit";
import { runPageSpeedForDevices } from "@/lib/pagespeed/client";
import { generateAiRecommendations, AiRecommendationError } from "@/lib/ai/gemini";
import { getPlan } from "@/lib/stripe/plans";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export const maxDuration = 120;

function overallScoreOf(scores) {
  const values = scores.filter((s) => typeof s === "number");
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

export async function GET(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const websiteId = searchParams.get("websiteId");

  let query = supabase.from("audits").select("*").order("created_at", { ascending: false });
  if (websiteId) query = query.eq("website_id", websiteId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ audits: data });
}

export async function POST(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rate = checkRateLimit(`audits:create:${user.id}:${getClientIp(request)}`, 10);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many audit requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createAuditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const { data: website, error: websiteError } = await supabase
    .from("websites")
    .select("*")
    .eq("id", parsed.data.websiteId)
    .eq("user_id", user.id)
    .single();

  if (websiteError || !website) {
    return NextResponse.json({ error: "Website not found" }, { status: 404 });
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("plan")
    .eq("user_id", user.id)
    .maybeSingle();
  const plan = getPlan(subscription?.plan || "free");

  // Server-side device enforcement: Free plan is mobile-only regardless of request.
  const devices =
    parsed.data.device === "both"
      ? plan.devices
      : plan.devices.includes(parsed.data.device)
        ? [parsed.data.device]
        : ["mobile"];

  const { data: usageRows, error: usageError } = await supabase.rpc("check_and_increment_usage", {
    p_user_id: user.id,
    p_limit: plan.auditsPerMonth,
  });

  if (usageError) {
    return NextResponse.json({ error: "Could not verify usage limits" }, { status: 500 });
  }

  const usage = usageRows?.[0];
  if (!usage?.allowed) {
    return NextResponse.json(
      {
        error: `You've used all ${plan.auditsPerMonth} audits included in your ${plan.name} plan this month. Upgrade for more.`,
      },
      { status: 403 }
    );
  }

  const { data: audit, error: auditError } = await supabase
    .from("audits")
    .insert({
      website_id: website.id,
      user_id: user.id,
      url: website.url,
      device: parsed.data.device,
      status: "running",
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (auditError) {
    return NextResponse.json({ error: auditError.message }, { status: 500 });
  }

  try {
    const [seoResult, pagespeedResult] = await Promise.all([
      runSeoAudit(website.url, { maxCrawlPages: plan.maxCrawlPages }),
      runPageSpeedForDevices(website.url, devices),
    ]);

    const primaryPsi = pagespeedResult.mobile?.scores ? pagespeedResult.mobile : pagespeedResult[devices[0]];

    const performanceScore = primaryPsi?.scores?.performance ?? null;
    const accessibilityScore = primaryPsi?.scores?.accessibility ?? null;
    const bestPracticesScore = primaryPsi?.scores?.bestPractices ?? null;
    const psiSeoScore = primaryPsi?.scores?.seo ?? null;

    const overallScore = overallScoreOf([
      seoResult.technicalScore,
      performanceScore,
      accessibilityScore,
      bestPracticesScore,
    ]);

    let aiRecommendations = null;
    let aiError = null;
    if (plan.aiRecommendations) {
      try {
        aiRecommendations = await generateAiRecommendations({
          url: website.url,
          seo: seoResult.seo,
          pagespeed: pagespeedResult,
          checks: { critical: seoResult.critical, warnings: seoResult.warnings, passed: seoResult.passed },
        });
      } catch (err) {
        aiError = err instanceof AiRecommendationError ? err.message : "AI analysis failed";
      }
    }

    const resultRows = [
      { audit_id: audit.id, section: "seo", data: seoResult.seo },
      {
        audit_id: audit.id,
        section: "issues",
        data: {
          critical: seoResult.critical,
          warnings: seoResult.warnings,
          passed: seoResult.passed,
          robotsTxt: seoResult.robotsTxt,
          sitemap: seoResult.sitemap,
          brokenLinks: seoResult.brokenLinks,
          siteWide: seoResult.siteWide,
        },
      },
    ];

    if (pagespeedResult.mobile) {
      resultRows.push({ audit_id: audit.id, section: "pagespeed_mobile", data: pagespeedResult.mobile });
    }
    if (pagespeedResult.desktop) {
      resultRows.push({ audit_id: audit.id, section: "pagespeed_desktop", data: pagespeedResult.desktop });
    }
    if (aiRecommendations) {
      resultRows.push({ audit_id: audit.id, section: "ai_recommendations", data: aiRecommendations });
    } else if (aiError) {
      resultRows.push({ audit_id: audit.id, section: "ai_recommendations", data: { error: aiError } });
    }

    await supabase.from("audit_results").insert(resultRows);

    const { data: completedAudit } = await supabase
      .from("audits")
      .update({
        status: "completed",
        overall_score: overallScore,
        technical_score: seoResult.technicalScore,
        performance_score: performanceScore,
        accessibility_score: accessibilityScore,
        best_practices_score: bestPracticesScore,
        seo_score: psiSeoScore,
        completed_at: new Date().toISOString(),
      })
      .eq("id", audit.id)
      .select()
      .single();

    return NextResponse.json({ audit: completedAudit }, { status: 201 });
  } catch (err) {
    const message = err instanceof AuditFetchError ? err.message : "The audit could not be completed";
    await supabase
      .from("audits")
      .update({ status: "failed", error_message: message, completed_at: new Date().toISOString() })
      .eq("id", audit.id);

    return NextResponse.json({ error: message, auditId: audit.id }, { status: 422 });
  }
}
