import Link from "next/link";
import { Globe, ClipboardCheck, Gauge, AlertTriangle, PlusCircle } from "lucide-react";
import { getCurrentAccount } from "@/lib/data/account";
import { getDashboardData } from "@/lib/data/dashboard";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/dashboard/StatCard";
import { ScoreTrendChart } from "@/components/dashboard/ScoreTrendChart";
import { DeviceComparisonChart } from "@/components/dashboard/DeviceComparisonChart";

export const metadata = { title: "Dashboard — SiteAudit AI" };

const STATUS_TONE = { completed: "success", running: "info", pending: "neutral", failed: "danger" };

export default async function DashboardPage() {
  const account = await getCurrentAccount();
  const data = await getDashboardData(account.user.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="mt-1 text-sm text-foreground-muted">
            {account.usage.remaining} of {account.plan.auditsPerMonth} audits remaining this month on the {account.plan.name} plan.
          </p>
        </div>
        <Button href="/audits/new">
          <PlusCircle className="size-4" /> New audit
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Globe} label="Websites audited" value={data.totalWebsites} tone="blue" />
        <StatCard icon={ClipboardCheck} label="Completed audits" value={data.completedAudits} tone="violet" />
        <StatCard icon={Gauge} label="Average SEO score" value={data.averageScore ?? "—"} tone="success" />
        <StatCard icon={AlertTriangle} label="Critical issues (recent)" value={data.criticalIssuesCount} tone="danger" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Score trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ScoreTrendChart data={data.scoreTrend} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Mobile vs desktop</CardTitle>
          </CardHeader>
          <CardContent>
            <DeviceComparisonChart data={data.deviceComparison} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent audits</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentAudits.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No audits yet"
              description="Run your first SEO audit to see results here."
              action={
                <Button href="/audits/new" size="sm">
                  Run your first audit
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {data.recentAudits.map((audit) => (
                <Link
                  key={audit.id}
                  href={`/audits/${audit.id}`}
                  className="flex items-center justify-between gap-4 py-3 hover:bg-surface-muted/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{audit.websites?.name || audit.url}</p>
                    <p className="text-xs text-foreground-muted">{new Date(audit.created_at).toLocaleString()}</p>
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
