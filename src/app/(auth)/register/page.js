"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { registerAction } from "../actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(registerAction, null);

  if (state?.success) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-bg">
          <CheckCircle2 className="size-6 text-success" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Check your inbox</h1>
        <p className="text-sm text-foreground-muted">
          We sent a confirmation link to your email. Click it to activate your account.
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
        <h1 className="text-2xl font-bold text-foreground">Create your account</h1>
        <p className="text-sm text-foreground-muted">
          Start with 3 free audits a month, no credit card required.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        <Input id="fullName" name="fullName" label="Full name" placeholder="Jane Doe" required />
        <Input id="email" name="email" type="email" label="Email" placeholder="you@company.com" required />
        <Input
          id="password"
          name="password"
          type="password"
          label="Password"
          placeholder="At least 8 characters"
          required
        />

        {state?.error && <p className="text-sm text-danger">{state.error}</p>}

        <Button type="submit" className="w-full" loading={pending}>
          Create account
        </Button>
      </form>

      <p className="text-center text-sm text-foreground-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand-blue-600 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
