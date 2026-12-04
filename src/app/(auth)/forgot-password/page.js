"use client";

import { useActionState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { forgotPasswordAction } from "../actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, null);

  if (state?.success) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-info-bg">
          <MailCheck className="size-6 text-info" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Check your email</h1>
        <p className="text-sm text-foreground-muted">
          If an account exists for that address, we&apos;ve sent a password reset link.
        </p>
        <Button href="/login" variant="secondary" className="w-full">
          Back to login
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold text-foreground">Reset your password</h1>
        <p className="text-sm text-foreground-muted">
          Enter your email and we&apos;ll send you a reset link.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        <Input id="email" name="email" type="email" label="Email" placeholder="you@company.com" required />

        {state?.error && <p className="text-sm text-danger">{state.error}</p>}

        <Button type="submit" className="w-full" loading={pending}>
          Send reset link
        </Button>
      </form>

      <p className="text-center text-sm text-foreground-muted">
        <Link href="/login" className="font-medium text-brand-blue-600 hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}
