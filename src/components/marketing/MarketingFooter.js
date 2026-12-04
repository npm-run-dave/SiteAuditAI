import Link from "next/link";
import { Gauge } from "lucide-react";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
          <span className="flex size-7 items-center justify-center rounded-lg bg-accent-gradient text-white">
            <Gauge className="size-4" />
          </span>
          SiteAudit AI
        </Link>
        <p className="text-xs text-foreground-muted">
          &copy; {new Date().getFullYear()} SiteAudit AI. All rights reserved.
        </p>
        <div className="flex gap-5 text-xs text-foreground-muted">
          <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
          <Link href="/login" className="hover:text-foreground">Log in</Link>
          <Link href="/register" className="hover:text-foreground">Sign up</Link>
        </div>
      </div>
    </footer>
  );
}
