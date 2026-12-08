import Link from "next/link";
import {
  Gauge,
  Search,
  Zap,
  Sparkles,
  FileText,
  ShieldCheck,
  LineChart,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const FEATURES = [
  {
    icon: Search,
    title: "Real technical SEO crawl",
    description:
      "Titles, meta descriptions, heading structure, canonical tags, robots directives, image alt text, internal/external links, Open Graph and JSON-LD — parsed straight from live HTML.",
  },
  {
    icon: Zap,
    title: "Google PageSpeed Insights",
    description:
      "Performance, Accessibility, Best Practices and SEO scores plus Core Web Vitals (LCP, FCP, CLS, TBT, Speed Index) for mobile and desktop.",
  },
  {
    icon: Sparkles,
    title: "Gemini AI recommendations",
    description:
      "Gemini reads your actual audit results and writes a prioritized action plan, suggested titles and meta descriptions — never invented scores.",
  },
  {
    icon: FileText,
    title: "Shareable PDF reports",
    description: "Export a polished report for clients or stakeholders in one click.",
  },
  {
    icon: LineChart,
    title: "Track progress over time",
    description: "Re-run audits and compare score history per website as you ship fixes.",
  },
  {
    icon: ShieldCheck,
    title: "Built for safety",
    description: "SSRF-hardened fetching, strict URL validation, and per-plan rate limits.",
  },
];

const STEPS = [
  { title: "Add your website", description: "Enter any public URL — we validate it's safe and reachable." },
  { title: "We crawl & benchmark", description: "Real HTML parsing plus a live Google PageSpeed Insights run." },
  { title: "Gemini prioritizes fixes", description: "Get a plain-English action plan ranked by impact." },
];

export const metadata = {
  alternates: { canonical: "/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SiteAudit AI",
  applicationCategory: "SEO Tool",
  operatingSystem: "Web",
  description:
    "AI-powered website SEO auditor providing real technical SEO crawls, Google PageSpeed Insights Core Web Vitals, and prioritized Gemini AI recommendations.",
  offers: [
    { "@type": "Offer", name: "Free", price: "0", priceCurrency: "PHP" },
    { "@type": "Offer", name: "Pro", price: "499", priceCurrency: "PHP" },
    { "@type": "Offer", name: "Business", price: "1499", priceCurrency: "PHP" },
  ],
};

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MarketingHeader />

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 -top-40 h-[480px] bg-accent-gradient opacity-10 blur-3xl" />
          <div className="relative mx-auto max-w-5xl px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28">
            <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-medium text-foreground-muted">
              <Gauge className="size-3.5 text-brand-blue-600" />
              AI-powered website SEO auditor
            </div>
            <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Find every SEO issue holding your site back —{" "}
              <span className="text-accent-gradient">before Google does.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-foreground-muted sm:text-lg">
              Enter a URL and get a real technical SEO crawl, Google PageSpeed Core Web Vitals,
              and a prioritized Gemini AI action plan — not a guess.
            </p>

            <form action="/register" className="mx-auto mt-8 flex max-w-lg flex-col gap-3 sm:flex-row">
              <input
                type="text"
                placeholder="yourwebsite.com"
                className="h-12 flex-1 rounded-xl border border-border bg-surface px-4 text-sm outline-none focus:border-brand-blue-500 focus:ring-2 focus:ring-brand-blue-500/15"
              />
              <Button type="submit" size="lg" className="shrink-0">
                Audit my site <ArrowRight className="size-4" />
              </Button>
            </form>
            <p className="mt-3 text-xs text-foreground-muted">
              Free plan includes 3 audits a month. No credit card required.
            </p>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="text-3xl font-bold text-foreground">Everything a real audit needs</h2>
            <p className="mt-3 text-foreground-muted">
              No fabricated scores. Every number on the report comes from a live crawl or a live
              PageSpeed Insights call.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="p-6">
                <div className="flex size-10 items-center justify-center rounded-xl bg-brand-blue-50 text-brand-blue-600">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-4 font-semibold text-foreground">{title}</h3>
                <p className="mt-1.5 text-sm text-foreground-muted">{description}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="bg-surface-muted/60 py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <h2 className="text-center text-3xl font-bold text-foreground">How it works</h2>
            <div className="mt-12 grid gap-8 sm:grid-cols-3">
              {STEPS.map((step, i) => (
                <div key={step.title} className="relative text-center">
                  <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent-gradient text-lg font-bold text-white">
                    {i + 1}
                  </div>
                  <h3 className="mt-4 font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-foreground-muted">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <Card className="bg-foreground p-10 text-center text-white">
            <h2 className="text-2xl font-bold sm:text-3xl">Ready to see what&apos;s really going on?</h2>
            <p className="mx-auto mt-3 max-w-md text-white/70">
              Run your first audit in minutes. Upgrade any time for more audits and AI insights.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button href="/register" size="lg">
                Start free audit
              </Button>
              <Button href="/pricing" variant="secondary" size="lg" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                View pricing
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-white/60">
              {["No credit card to start", "Cancel anytime", "Your data stays yours"].map((t) => (
                <span key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5" /> {t}
                </span>
              ))}
            </div>
          </Card>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
