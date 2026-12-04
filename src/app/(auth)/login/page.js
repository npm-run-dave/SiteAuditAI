"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loginAction } from "../actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

function AuthCallbackError() {
  const searchParams = useSearchParams();
  if (searchParams.get("error") !== "auth_callback_failed") return null;

  return (
    <p className="rounded-xl border border-danger/20 bg-danger-bg px-3 py-2 text-sm text-danger">
      That confirmation link is invalid or expired. Please try again.
    </p>
  );
}

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, null);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
        <p className="text-sm text-foreground-muted">Log in to your SiteAudit AI account.</p>
      </div>

      <Suspense fallback={null}>
        <AuthCallbackError />
      </Suspense>

      <form action={formAction} className="space-y-4">
        <Input id="email" name="email" type="email" label="Email" placeholder="you@company.com" required />
        <Input id="password" name="password" type="password" label="Password" placeholder="••••••••" required />

        {state?.error && <p className="text-sm text-danger">{state.error}</p>}

        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs font-medium text-brand-blue-600 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full" loading={pending}>
          Log in
        </Button>
      </form>

      <p className="text-center text-sm text-foreground-muted">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-medium text-brand-blue-600 hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
