import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createWebsiteSchema } from "@/lib/validation/schemas";
import { normalizeUrl, assertSafeUrl, UnsafeUrlError } from "@/lib/security/url-validation";
import { getPlan } from "@/lib/stripe/plans";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("websites")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ websites: data });
}

export async function POST(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rate = checkRateLimit(`websites:create:${user.id}:${getClientIp(request)}`, 20);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createWebsiteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const normalized = normalizeUrl(parsed.data.url);

  let validatedUrl;
  try {
    validatedUrl = await assertSafeUrl(normalized);
  } catch (err) {
    if (err instanceof UnsafeUrlError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }

  const [{ data: subscription }, { count: existingCount }] = await Promise.all([
    supabase.from("subscriptions").select("plan").eq("user_id", user.id).maybeSingle(),
    supabase.from("websites").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);

  const plan = getPlan(subscription?.plan || "free");
  if ((existingCount || 0) >= plan.maxWebsites) {
    return NextResponse.json(
      {
        error: `Your ${plan.name} plan allows up to ${plan.maxWebsites} website${plan.maxWebsites === 1 ? "" : "s"}. Upgrade to add more.`,
      },
      { status: 403 }
    );
  }

  const { data: website, error } = await supabase
    .from("websites")
    .insert({
      user_id: user.id,
      url: validatedUrl.toString(),
      domain: validatedUrl.hostname,
      name: parsed.data.name || validatedUrl.hostname,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "You already added this website." }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ website }, { status: 201 });
}
