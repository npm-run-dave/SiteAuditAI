import Link from "next/link";
import { Globe, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { EmptyState } from "@/components/ui/EmptyState";
import { AddWebsiteForm } from "@/components/dashboard/AddWebsiteForm";
import { DeleteWebsiteButton } from "@/components/dashboard/DeleteWebsiteButton";

export const metadata = { title: "Websites — SiteAudit AI" };

export default async function WebsitesPage() {
  const supabase = await createClient();
  const { data: websites } = await supabase
    .from("websites")
    .select("*")
    .order("created_at", { ascending: false });

  const websiteList = websites || [];

  const summaries = await Promise.all(
    websiteList.map(async (site) => {
      const { count } = await supabase
        .from("audits")
        .select("id", { count: "exact", head: true })
        .eq("website_id", site.id);

      const { data: latest } = await supabase
        .from("audits")
        .select("overall_score, status, created_at")
        .eq("website_id", site.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      return { ...site, auditCount: count || 0, latest };
    })
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Websites</h1>
        <p className="mt-1 text-sm text-foreground-muted">Track and audit your websites over time.</p>
      </div>

      <Card className="p-5">
        <AddWebsiteForm />
      </Card>

      {summaries.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No websites yet"
          description="Add your first website above to run its first SEO audit."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {summaries.map((site) => (
            <Card key={site.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{site.name}</p>
                  <p className="truncate text-xs text-foreground-muted">{site.url}</p>
                </div>
                <DeleteWebsiteButton websiteId={site.id} />
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div className="space-y-1">
                  <Badge tone="neutral">{site.auditCount} audit{site.auditCount === 1 ? "" : "s"}</Badge>
                  {site.latest?.status === "failed" && <Badge tone="danger">Last audit failed</Badge>}
                </div>
                {typeof site.latest?.overall_score === "number" && (
                  <ScoreRing score={site.latest.overall_score} size={56} stroke={6} />
                )}
              </div>

              <Link
                href={`/websites/${site.id}`}
                className="mt-4 flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm font-medium text-brand-blue-600 hover:bg-surface-muted"
              >
                View audit history
                <ArrowRight className="size-4" />
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
