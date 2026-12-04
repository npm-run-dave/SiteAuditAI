import { AlertTriangle } from "lucide-react";
import { Button } from "./Button";

export function ErrorState({ title = "Something went wrong", description, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-danger/20 bg-danger-bg px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-surface shadow-sm">
        <AlertTriangle className="size-6 text-danger" />
      </div>
      <div className="space-y-1">
        <p className="font-semibold text-foreground">{title}</p>
        {description && <p className="max-w-sm text-sm text-foreground-muted">{description}</p>}
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
