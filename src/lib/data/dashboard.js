import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getDashboardData(userId) {
  const supabase = await createClient();

  const [{ count: totalWebsites }, { count: completedAudits }, { data: audits }] = await Promise.all([
    supabase.from("websites").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase
      .from("audits")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "completed"),
    supabase
      .from("audits")
      .select("*, websites(name, url)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const auditList = audits || [];
  const completed = auditList.filter((a) => a.status === "completed");

  const averageScore =
    completed.length > 0
      ? Math.round(completed.reduce((sum, a) => sum + (a.overall_score || 0), 0) / completed.length)
      : null;

  const scoreTrend = [...completed]
    .slice(0, 10)
    .reverse()
    .map((a) => ({
      date: new Date(a.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      overall: a.overall_score,
      technical: a.technical_score,
      performance: a.performance_score,
    }));

  const mobileAudits = completed.filter((a) => a.device === "mobile" || a.device === "both");
  const desktopAudits = completed.filter((a) => a.device === "desktop" || a.device === "both");

  const avg = (list, key) => {
    const values = list.map((a) => a[key]).filter((v) => typeof v === "number");
    if (values.length === 0) return 0;
    return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  };

  const deviceComparison = [
    { metric: "Performance", mobile: avg(mobileAudits, "performance_score"), desktop: avg(desktopAudits, "performance_score") },
    { metric: "Accessibility", mobile: avg(mobileAudits, "accessibility_score"), desktop: avg(desktopAudits, "accessibility_score") },
    { metric: "Best Practices", mobile: avg(mobileAudits, "best_practices_score"), desktop: avg(desktopAudits, "best_practices_score") },
  ];

  let criticalIssuesCount = 0;
  const recentAuditIds = completed.slice(0, 5).map((a) => a.id);
  if (recentAuditIds.length > 0) {
    const { data: issueRows } = await supabase
      .from("audit_results")
      .select("audit_id, data")
      .eq("section", "issues")
      .in("audit_id", recentAuditIds);

    criticalIssuesCount = (issueRows || []).reduce((sum, row) => sum + (row.data?.critical?.length || 0), 0);
  }

  return {
    totalWebsites: totalWebsites || 0,
    completedAudits: completedAudits || 0,
    averageScore,
    recentAudits: auditList.slice(0, 8),
    scoreTrend,
    deviceComparison,
    criticalIssuesCount,
  };
}
