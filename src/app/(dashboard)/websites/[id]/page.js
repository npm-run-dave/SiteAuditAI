import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAccount } from "@/lib/data/account";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ScoreTrendChart } from "@/components/dashboard/ScoreTrendChart";
import { RunAuditButton } from "@/components/dashboard/RunAuditButton";

export const metadata = { title: "Website — SiteAudit AI" };

const STATUS_TONE = { completed: "success", running: "info", pending: "neutral", failed: "danger" };

export default async function WebsiteDetailPage({ params }) {
  const { id } = await params;
  const supabase = await createClient();
  const account = await getCurrentAccount();
  const defaultDevice = account.plan.devices.includes("desktop") ? "both" : "mobile";

  const { data: website } = await supabase.from("websites").select("*").eq("id", id).single();
  if (!website) notFound();

  const { data: audits } = await supabase
    .from("audits")
    .select("*")
    .eq("website_id", id)
    .order("created_at", { ascending: false });

  const auditList = audits || [];
  const chartData = [...auditList]
    .filter((a) => a.status === "completed")
    .reverse()
    .map((a) => ({
      date: new Date(a.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      overall: a.overall_score,
      technical: a.technical_score,
      performance: a.performance_score,
    }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{website.name}</h1>
          <p className="mt-1 text-sm text-foreground-muted">{website.url}</p>
        </div>
        <RunAuditButton websiteId={website.id} device={defaultDevice} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Score history</CardTitle>
        </CardHeader>
        <CardContent>
          <ScoreTrendChart data={chartData} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit history</CardTitle>
        </CardHeader>
        <CardContent>
          {auditList.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No audits yet" description="Run your first audit for this website." />
          ) : (
            <div className="divide-y divide-border">
              {auditList.map((audit) => (
                <Link
                  key={audit.id}
                  href={`/audits/${audit.id}`}
                  className="flex items-center justify-between gap-4 py-3 hover:bg-surface-muted/50"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {new Date(audit.created_at).toLocaleString()}
                    </p>
                    <p className="text-xs capitalize text-foreground-muted">{audit.device} audit</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {typeof audit.overall_score === "number" && (
                      <span className="text-sm font-semibold text-foreground">{audit.overall_score}</span>
                    )}
                    <Badge tone={STATUS_TONE[audit.status] || "neutral"}>{audit.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
