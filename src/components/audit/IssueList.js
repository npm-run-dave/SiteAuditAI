import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const CONFIG = {
  critical: { icon: AlertCircle, tone: "text-danger", bg: "bg-danger-bg", label: "Critical errors" },
  warning: { icon: AlertTriangle, tone: "text-warning", bg: "bg-warning-bg", label: "Warnings" },
  passed: { icon: CheckCircle2, tone: "text-success", bg: "bg-success-bg", label: "Passed checks" },
};

export function IssueList({ type, items }) {
  const { icon: Icon, tone, bg, label } = CONFIG[type];

  if (!items || items.length === 0) {
    return (
      <div>
        <h3 className={cn("mb-2 flex items-center gap-2 text-sm font-semibold", tone)}>
          <Icon className="size-4" /> {label} (0)
        </h3>
        <p className="text-xs text-foreground-muted">None found.</p>
      </div>
    );
  }

  return (
    <div>
      <h3 className={cn("mb-2 flex items-center gap-2 text-sm font-semibold", tone)}>
        <Icon className="size-4" /> {label} ({items.length})
      </h3>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className={cn("rounded-xl p-3", bg)}>
            <p className="text-sm font-medium text-foreground">{item.title}</p>
            <p className="mt-0.5 text-xs text-foreground-muted">{item.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
