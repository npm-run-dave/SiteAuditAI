import { cn } from "@/lib/utils/cn";

const RATING_TONE = {
  good: "text-success",
  "needs-improvement": "text-warning",
  poor: "text-danger",
};

export function MetricCard({ label, value, rating }) {
  return (
    <div className="rounded-xl border border-border p-3 text-center">
      <p className="text-xs text-foreground-muted">{label}</p>
      <p className={cn("mt-1 text-lg font-bold", RATING_TONE[rating] || "text-foreground")}>{value ?? "—"}</p>
    </div>
  );
}
