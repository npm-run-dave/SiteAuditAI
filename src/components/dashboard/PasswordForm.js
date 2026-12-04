"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { updatePasswordAction } from "@/app/(dashboard)/settings/actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(updatePasswordAction, null);
  const formRef = useRef(null);

  useEffect(() => {
    if (state?.success) {
      toast.success("Password updated");
      formRef.current?.reset();
    }
    if (state?.error) toast.error(state.error);
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <Input id="password" name="password" type="password" label="New password" placeholder="At least 8 characters" required />
      <Button type="submit" loading={pending}>
        Update password
      </Button>
    </form>
  );
}
