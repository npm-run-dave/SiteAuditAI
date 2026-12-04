import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { planIdFromPriceId } from "@/lib/stripe/plans";

export const runtime = "nodejs";

async function resolveUserId(admin, stripeCustomerId, subscriptionMetadata) {
  if (subscriptionMetadata?.supabase_user_id) return subscriptionMetadata.supabase_user_id;

  const { data } = await admin
    .from("subscriptions")
    .select("user_id")
    .eq("stripe_customer_id", stripeCustomerId)
    .maybeSingle();

  return data?.user_id || null;
}

async function syncSubscription(admin, subscription) {
  const userId = await resolveUserId(admin, subscription.customer, subscription.metadata);
  if (!userId) return;

  const item = subscription.items?.data?.[0];
  const priceId = item?.price?.id || null;
  const planId = planIdFromPriceId(priceId) || "free";

  // Stripe moved current_period_start/end from the subscription object to
  // the subscription item as of API version 2025-03-31; fall back to the
  // top-level fields for accounts still pinned to an older version.
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;

  await admin
    .from("subscriptions")
    .update({
      plan: planId,
      status: subscription.status,
      stripe_customer_id: subscription.customer,
      stripe_subscription_id: subscription.id,
      stripe_price_id: priceId,
      current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: subscription.cancel_at_period_end,
    })
    .eq("user_id", userId);

  await admin.from("profiles").update({ plan: planId }).eq("id", userId);
}

async function handleSubscriptionDeleted(admin, subscription) {
  const userId = await resolveUserId(admin, subscription.customer, subscription.metadata);
  if (!userId) return;

  await admin
    .from("subscriptions")
    .update({ plan: "free", status: "canceled", cancel_at_period_end: false })
    .eq("user_id", userId);

  await admin.from("profiles").update({ plan: "free" }).eq("id", userId);
}

export async function POST(request) {
  const signature = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const stripe = getStripe();
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return NextResponse.json({ error: `Webhook signature verification failed: ${err.message}` }, { status: 400 });
  }

  const admin = createAdminClient();

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await syncSubscription(admin, event.data.object);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(admin, event.data.object);
        break;
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.subscription) {
          const subscription = await stripe.subscriptions.retrieve(session.subscription);
          await syncSubscription(admin, subscription);
        }
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error("Stripe webhook handler error", err);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
