import { Suspense } from "react";
import { Check } from "lucide-react";
import { getCurrentAccount } from "@/lib/data/account";
import { PLANS } from "@/lib/stripe/plans";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { UpgradeButton } from "@/components/dashboard/UpgradeButton";
import { ManageBillingButton } from "@/components/dashboard/ManageBillingButton";
import { CheckoutStatusBanner } from "@/components/dashboard/CheckoutStatusBanner";
import { cn } from "@/lib/utils/cn";

export const metadata = { title: "Billing — SiteAudit AI" };

export default async function BillingPage() {
  const account = await getCurrentAccount();
  const currentPlanId = account.plan.id;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <Suspense fallback={null}>
        <CheckoutStatusBanner currentPlanId={currentPlanId} />
      </Suspense>

      <div>
        <h1 className="text-2xl font-bold text-foreground">Billing</h1>
        <p className="mt-1 text-sm text-foreground-muted">Manage your plan and usage.</p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-foreground-muted">Current plan</p>
            <div className="mt-1 flex items-center gap-2">
              <h2 className="text-xl font-semibold text-foreground">{account.plan.name}</h2>
              <Badge tone="brand">{account.plan.priceLabel}/mo</Badge>
            </div>
          </div>
          {account.subscription?.stripe_customer_id && (
            <ManageBillingButton variant="secondary">Manage billing</ManageBillingButton>
          )}
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="text-foreground-muted">Audits this month</span>
            <span className="font-medium text-foreground">
              {account.usage.used} / {account.plan.auditsPerMonth}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-accent-gradient transition-all"
              style={{
                width: `${Math.min(100, (account.usage.used / account.plan.auditsPerMonth) * 100)}%`,
              }}
            />
          </div>
        </div>
      </Card>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-foreground">Available plans</h2>
        <div className="grid gap-6 lg:grid-cols-3">
          {[PLANS.free, PLANS.pro, PLANS.business].map((plan) => {
            const isCurrent = plan.id === currentPlanId;
            return (
              <Card
                key={plan.id}
                className={cn("flex flex-col p-6", isCurrent && "border-brand-blue-500 ring-2 ring-brand-blue-500/20")}
              >
                <h3 className="font-semibold text-foreground">{plan.name}</h3>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-foreground">{plan.priceLabel}</span>
                  {plan.price > 0 && <span className="text-xs text-foreground-muted">/month</span>}
                </div>
                <ul className="mt-4 flex-1 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-foreground-muted">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-success" />
                      {f}
                    </li>
                  ))}
                </ul>
                {isCurrent ? (
                  <Button variant="secondary" className="mt-6 w-full" disabled>
                    Current plan
                  </Button>
                ) : plan.id === "free" ? (
                  <ManageBillingButton variant="secondary" className="mt-6 w-full">
                    Downgrade via portal
                  </ManageBillingButton>
                ) : (
                  <UpgradeButton planId={plan.id} className="mt-6 w-full">
                    Upgrade to {plan.name}
                  </UpgradeButton>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
