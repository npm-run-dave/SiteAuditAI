import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils/cn";

export function StatCard({ icon: Icon, label, value, tone = "blue" }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-10 items-center justify-center rounded-xl",
            tone === "blue" && "bg-brand-blue-50 text-brand-blue-600",
            tone === "violet" && "bg-brand-violet-50 text-brand-violet-500",
            tone === "success" && "bg-success-bg text-success",
            tone === "danger" && "bg-danger-bg text-danger"
          )}
        >
          <Icon className="size-5" />
        </span>
        <div>
          <p className="text-xs font-medium text-foreground-muted">{label}</p>
          <p className="text-xl font-bold text-foreground">{value}</p>
        </div>
      </div>
    </Card>
  );
}
