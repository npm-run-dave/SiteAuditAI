"use client";

import { useActionState } from "react";
import { resetPasswordAction } from "../actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function ResetPasswordPage() {
  const [state, formAction, pending] = useActionState(resetPasswordAction, null);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold text-foreground">Set a new password</h1>
        <p className="text-sm text-foreground-muted">Choose a strong, unique password.</p>
      </div>

      <form action={formAction} className="space-y-4">
        <Input
          id="password"
          name="password"
          type="password"
          label="New password"
          placeholder="At least 8 characters"
          required
        />

        {state?.error && <p className="text-sm text-danger">{state.error}</p>}

        <Button type="submit" className="w-full" loading={pending}>
          Update password
        </Button>
      </form>
    </div>
  );
}
