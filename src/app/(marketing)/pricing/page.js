import { Check } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PLANS } from "@/lib/stripe/plans";
import { cn } from "@/lib/utils/cn";

export const metadata = {
  title: "Pricing",
  description:
    "Simple, usage-based pricing for SiteAudit AI. Start free with 3 audits a month, or upgrade to Pro or Business for AI recommendations, PDF exports, and historical tracking.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Pricing — SiteAudit AI",
    description: "Simple, usage-based pricing for SiteAudit AI's SEO audits.",
    url: "/pricing",
  },
};

export default function PricingPage() {
  const plans = [PLANS.free, PLANS.pro, PLANS.business];

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingHeader />

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-4xl font-bold text-foreground">Simple, usage-based pricing</h1>
          <p className="mx-auto mt-4 max-w-xl text-foreground-muted">
            Start free. Upgrade when you need more audits, AI recommendations, and multi-site
            tracking.
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => {
              const featured = plan.id === "pro";
              return (
                <Card
                  key={plan.id}
                  className={cn(
                    "flex flex-col p-8",
                    featured && "border-brand-blue-500 ring-2 ring-brand-blue-500/20"
                  )}
                >
                  {featured && (
                    <span className="mb-4 w-fit rounded-full bg-brand-blue-50 px-3 py-1 text-xs font-semibold text-brand-blue-700">
                      Most popular
                    </span>
                  )}
                  <h2 className="text-lg font-semibold text-foreground">{plan.name}</h2>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-foreground">{plan.priceLabel}</span>
                    {plan.price > 0 && <span className="text-sm text-foreground-muted">/month</span>}
                  </div>

                  <ul className="mt-6 flex-1 space-y-3">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-foreground-muted">
                        <Check className="mt-0.5 size-4 shrink-0 text-success" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Button
                    href={plan.id === "free" ? "/register" : "/billing"}
                    variant={featured ? "primary" : "secondary"}
                    className="mt-8 w-full"
                  >
                    {plan.id === "free" ? "Start for free" : `Choose ${plan.name}`}
                  </Button>
                </Card>
              );
            })}
          </div>
          <p className="mt-8 text-center text-xs text-foreground-muted">
            Prices in Philippine Pesos (₱). Plans renew monthly and can be canceled anytime from
            your billing settings.
          </p>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
