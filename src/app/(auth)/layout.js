import Link from "next/link";
import { Gauge } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-between p-8 sm:p-12">
        <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
          <span className="flex size-8 items-center justify-center rounded-lg bg-accent-gradient text-white">
            <Gauge className="size-4.5" />
          </span>
          SiteAudit AI
        </Link>
        <div className="mx-auto w-full max-w-sm py-12">{children}</div>
        <p className="text-xs text-foreground-muted">
          &copy; {new Date().getFullYear()} SiteAudit AI. All rights reserved.
        </p>
      </div>
      <div className="relative hidden overflow-hidden bg-foreground lg:block">
        <div className="absolute inset-0 bg-accent-gradient opacity-90" />
        <div className="relative flex h-full flex-col justify-center gap-6 p-16 text-white">
          <h2 className="text-3xl font-bold leading-tight">
            Know exactly what&apos;s holding your site back.
          </h2>
          <p className="max-w-md text-white/80">
            Real crawl data, Core Web Vitals from Google PageSpeed, and prioritized
            fixes from Gemini AI — in one audit.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-4">
            {[
              ["Technical SEO", "Titles, headings, canonicals, schema"],
              ["Performance", "LCP, CLS, TBT, Speed Index"],
              ["AI Action Plan", "Prioritized, written for humans"],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-sm font-semibold">{title}</p>
                <p className="mt-1 text-xs text-white/70">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
