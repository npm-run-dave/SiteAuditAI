"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function RunAuditButton({ websiteId, device = "mobile", children, ...props }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ websiteId, device }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not run audit");
      router.push(`/audits/${data.audit.id}`);
    } catch (err) {
      toast.error(err.message);
      setLoading(false);
    }
  }

  return (
    <Button onClick={handleClick} loading={loading} {...props}>
      {loading ? "Auditing…" : (children ?? <><Zap className="size-4" /> Run audit</>)}
    </Button>
  );
}
