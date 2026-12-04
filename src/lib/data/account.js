import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/stripe/plans";

function currentMonthRange() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return start.toISOString().slice(0, 10);
}

/**
 * Loads the signed-in user's profile, subscription, plan config, and
 * current-month usage in one round trip. Returns null when signed out.
 */
export async function getCurrentAccount() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: subscription }, { data: usage }] = await Promise.all([
    supabase.from("subscriptions").select("*").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("usage_tracking")
      .select("*")
      .eq("user_id", user.id)
      .eq("period_start", currentMonthRange())
      .maybeSingle(),
  ]);

  const planId = subscription?.plan || "free";
  const plan = getPlan(planId);

  return {
    user,
    subscription,
    plan,
    usage: {
      used: usage?.audits_used || 0,
      limit: plan.auditsPerMonth,
      remaining: Math.max(0, plan.auditsPerMonth - (usage?.audits_used || 0)),
    },
  };
}
