import { cn } from "@/lib/utils/cn";

export function Input({ className, label, error, id, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          "h-10 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground placeholder:text-foreground-muted/60 outline-none transition-colors focus:border-brand-blue-500 focus:ring-2 focus:ring-brand-blue-500/15",
          error && "border-danger focus:border-danger focus:ring-danger/15",
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
