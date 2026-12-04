import Link from "next/link";
import { Globe } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAccount } from "@/lib/data/account";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { NewAuditForm } from "@/components/dashboard/NewAuditForm";

export const metadata = { title: "New Audit — SiteAudit AI" };

export default async function NewAuditPage({ searchParams }) {
  const { websiteId } = await searchParams;
  const supabase = await createClient();
  const account = await getCurrentAccount();

  const { data: websites } = await supabase
    .from("websites")
    .select("id, name, url")
    .order("created_at", { ascending: false });

  const websiteList = websites || [];

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Run a new audit</h1>
        <p className="mt-1 text-sm text-foreground-muted">
          {account.usage.remaining} of {account.plan.auditsPerMonth} audits remaining this month.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Audit settings</CardTitle>
        </CardHeader>
        <CardContent>
          {websiteList.length === 0 ? (
            <EmptyState
              icon={Globe}
              title="Add a website first"
              description="You need at least one website before you can run an audit."
              action={
                <Button href="/websites" size="sm">
                  Add a website
                </Button>
              }
            />
          ) : account.usage.remaining <= 0 ? (
            <EmptyState
              icon={Globe}
              title="Monthly audit limit reached"
              description={`You've used all ${account.plan.auditsPerMonth} audits in your ${account.plan.name} plan this month.`}
              action={
                <Button href="/billing" size="sm">
                  Upgrade plan
                </Button>
              }
            />
          ) : (
            <NewAuditForm
              websites={websiteList}
              allowDesktop={account.plan.devices.includes("desktop")}
              defaultWebsiteId={websiteId}
            />
          )}
        </CardContent>
      </Card>

      {!account.plan.aiRecommendations && (
        <p className="text-center text-xs text-foreground-muted">
          <Link href="/billing" className="font-medium text-brand-blue-600 hover:underline">
            Upgrade to Pro
          </Link>{" "}
          to unlock AI-written recommendations and PDF exports.
        </p>
      )}
    </div>
  );
}
