import Link from "next/link";
import { notFound } from "next/navigation";
import { Globe2, FileWarning, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAccount } from "@/lib/data/account";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { ErrorState } from "@/components/ui/ErrorState";
import { IssueList } from "@/components/audit/IssueList";
import { MetricCard } from "@/components/audit/MetricCard";
import { AiRecommendations } from "@/components/audit/AiRecommendations";
import { SiteWideIssues } from "@/components/audit/SiteWideIssues";
import { DownloadPdfButton } from "@/components/audit/DownloadPdfButton";
import { RunAuditButton } from "@/components/dashboard/RunAuditButton";

export const metadata = { title: "Audit Report — SiteAudit AI" };

function DeviceMetrics({ title, psi }) {
  if (!psi || psi.error) {
    return (
      <Card className="p-5">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-2 text-xs text-foreground-muted">{psi?.error || "Not run for this audit."}</p>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <Badge tone={psi.coreWebVitalsAssessment === "good" ? "success" : psi.coreWebVitalsAssessment === "poor" ? "danger" : "warning"}>
          Core Web Vitals: {psi.coreWebVitalsAssessment || "n/a"}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-3">
        <ScoreRing score={psi.scores?.performance} size={64} stroke={6} label="Perf" />
        <ScoreRing score={psi.scores?.accessibility} size={64} stroke={6} label="A11y" />
        <ScoreRing score={psi.scores?.bestPractices} size={64} stroke={6} label="Practices" />
        <ScoreRing score={psi.scores?.seo} size={64} stroke={6} label="SEO" />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
        <MetricCard label="LCP" value={psi.metrics?.lcp?.display} rating={psi.ratings?.lcp} />
        <MetricCard label="FCP" value={psi.metrics?.fcp?.display} rating={psi.ratings?.fcp} />
        <MetricCard label="CLS" value={psi.metrics?.cls?.display} rating={psi.ratings?.cls} />
        <MetricCard label="TBT" value={psi.metrics?.tbt?.display} rating={psi.ratings?.tbt} />
        <MetricCard label="Speed Index" value={psi.metrics?.speedIndex?.display} rating={psi.ratings?.speedIndex} />
      </div>
    </Card>
  );
}

export default async function AuditReportPage({ params }) {
  const { id } = await params;
  const supabase = await createClient();
  const account = await getCurrentAccount();

  const [{ data: audit }, { data: results }] = await Promise.all([
    supabase.from("audits").select("*, websites(id, name, url, domain)").eq("id", id).single(),
    supabase.from("audit_results").select("*").eq("audit_id", id),
  ]);

  if (!audit) notFound();

  const sections = Object.fromEntries((results || []).map((r) => [r.section, r.data]));
  const issues = sections.issues || { critical: [], warnings: [], passed: [] };
  const seo = sections.seo;

  if (audit.status === "failed") {
    return (
      <div className="mx-auto max-w-2xl">
        <ErrorState title="This audit failed" description={audit.error_message} />
        <div className="mt-4 flex justify-center">
          <RunAuditButton websiteId={audit.website_id}>Try again</RunAuditButton>
        </div>
      </div>
    );
  }

  const fileName = `siteaudit-${audit.websites?.domain || "report"}-${new Date(audit.created_at)
    .toISOString()
    .slice(0, 10)}.pdf`;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-foreground-muted">
            <Globe2 className="size-4" />
            <Link href={`/websites/${audit.website_id}`} className="hover:underline">
              {audit.websites?.name}
            </Link>
          </div>
          <h1 className="mt-1 text-xl font-bold text-foreground">{audit.url}</h1>
          <p className="mt-1 text-xs text-foreground-muted">
            Audited {new Date(audit.created_at).toLocaleString()} · {audit.device}
          </p>
        </div>
        <div className="flex gap-2">
          {account.plan.pdfDownloads ? (
            <DownloadPdfButton targetId="audit-report-content" fileName={fileName} />
          ) : (
            <Button href="/billing" variant="secondary">
              Upgrade for PDF export
            </Button>
          )}
          <RunAuditButton websiteId={audit.website_id} device={audit.device}>
            Re-run audit
          </RunAuditButton>
        </div>
      </div>

      <div id="audit-report-content" className="space-y-6 bg-background">
        <Card className="p-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
            <ScoreRing score={audit.overall_score} size={88} label="Overall" />
            <ScoreRing score={audit.technical_score} size={88} label="Technical SEO" />
            <ScoreRing score={audit.performance_score} size={88} label="Performance" />
            <ScoreRing score={audit.accessibility_score} size={88} label="Accessibility" />
            <ScoreRing score={audit.best_practices_score} size={88} label="Best Practices" />
          </div>
        </Card>

        {seo && (
          <Card className="p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-foreground-muted">Title tag</p>
                <p className="mt-1 text-sm text-foreground">{seo.title.text || "Missing"}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-foreground-muted">Meta description</p>
                <p className="mt-1 text-sm text-foreground">{seo.metaDescription.text || "Missing"}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone={issues.robotsTxt?.exists ? "success" : "warning"}>
                robots.txt {issues.robotsTxt?.exists ? "found" : "missing"}
              </Badge>
              <Badge tone={issues.sitemap?.exists ? "success" : "warning"}>
                sitemap.xml {issues.sitemap?.exists ? "found" : "missing"}
              </Badge>
              <Badge tone={seo.openGraph.present ? "success" : "neutral"}>
                Open Graph {seo.openGraph.present ? "present" : "missing"}
              </Badge>
              <Badge tone={seo.jsonLd.present ? "success" : "neutral"}>
                Structured data {seo.jsonLd.present ? "present" : "missing"}
              </Badge>
              {issues.brokenLinks?.broken?.length > 0 && (
                <Badge tone="danger">{issues.brokenLinks.broken.length} broken links</Badge>
              )}
            </div>
          </Card>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <DeviceMetrics title="Mobile performance" psi={sections.pagespeed_mobile} />
          <DeviceMetrics title="Desktop performance" psi={sections.pagespeed_desktop} />
        </div>

        <Card className="p-6">
          <CardHeader className="p-0 pb-4">
            <CardTitle className="text-base">Technical SEO checks</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 p-0 sm:grid-cols-3">
            <IssueList type="critical" items={issues.critical} />
            <IssueList type="warning" items={issues.warnings} />
            <IssueList type="passed" items={issues.passed} />
          </CardContent>
        </Card>

        <Card className="p-6">
          <CardHeader className="p-0 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">Site-wide crawl</CardTitle>
              {issues.siteWide && <Badge tone="neutral">{issues.siteWide.pagesCrawled} pages crawled</Badge>}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {account.plan.maxCrawlPages > 1 ? (
              issues.siteWide ? (
                <SiteWideIssues siteWide={issues.siteWide} />
              ) : (
                <p className="text-sm text-foreground-muted">Site-wide crawl data is not available for this audit.</p>
              )
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-8 text-center">
                <FileWarning className="size-6 text-foreground-muted" />
                <p className="text-sm text-foreground-muted">
                  Upgrade to Pro to crawl up to 10 pages for duplicate titles, duplicate meta descriptions, and
                  redirect chains.
                </p>
                <Button href="/billing" size="sm">
                  Upgrade plan
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="p-6">
          <CardHeader className="p-0 pb-4">
            <CardTitle className="flex items-center gap-2 text-base text-foreground">
              <Sparkles className="size-4 text-brand-violet-500" /> AI recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {account.plan.aiRecommendations ? (
              sections.ai_recommendations ? (
                <AiRecommendations data={sections.ai_recommendations} />
              ) : (
                <p className="text-sm text-foreground-muted">AI recommendations are not available for this audit.</p>
              )
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-8 text-center">
                <FileWarning className="size-6 text-foreground-muted" />
                <p className="text-sm text-foreground-muted">
                  Upgrade to Pro to get Gemini AI&apos;s prioritized recommendations for this site.
                </p>
                <Button href="/billing" size="sm">
                  Upgrade plan
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
