"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

const POLL_INTERVAL_MS = 1500;
const MAX_POLLS = 10; // ~15s before giving up and asking for a manual refresh

// Stripe's browser redirect and its webhook delivery are two independent
// events with no guaranteed ordering — the redirect can land here before the
// webhook has updated the plan. Poll briefly instead of showing stale data.
export function CheckoutStatusBanner({ currentPlanId }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const checkout = searchParams.get("checkout");
  const [pollCount, setPollCount] = useState(0);
  const handledRef = useRef(false);

  useEffect(() => {
    if (checkout === "cancelled" && !handledRef.current) {
      handledRef.current = true;
      toast("Checkout cancelled — your plan hasn't changed.");
      router.replace("/billing");
    }
  }, [checkout, router]);

  useEffect(() => {
    if (checkout !== "success" || handledRef.current) return;

    if (currentPlanId !== "free") {
      handledRef.current = true;
      toast.dismiss("checkout-confirm");
      toast.success("Subscription updated!");
      router.replace("/billing");
      return;
    }

    if (pollCount === 0) {
      toast.loading("Confirming your subscription…", { id: "checkout-confirm" });
    }

    if (pollCount >= MAX_POLLS) {
      handledRef.current = true;
      toast.dismiss("checkout-confirm");
      toast("Payment received — confirmation is taking longer than usual. Refresh in a moment.");
      router.replace("/billing");
      return;
    }

    const timer = setTimeout(() => {
      setPollCount((count) => count + 1);
      router.refresh();
    }, POLL_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [checkout, currentPlanId, pollCount, router]);

  return null;
}
