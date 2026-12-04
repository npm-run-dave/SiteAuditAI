"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { updateProfileAction } from "@/app/(dashboard)/settings/actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function ProfileForm({ fullName, email }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, null);

  useEffect(() => {
    if (state?.success) toast.success("Profile updated");
    if (state?.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <Input id="email" label="Email" defaultValue={email} disabled />
      <Input id="fullName" name="fullName" label="Full name" defaultValue={fullName || ""} required />
      <Button type="submit" loading={pending}>
        Save changes
      </Button>
    </form>
  );
}
