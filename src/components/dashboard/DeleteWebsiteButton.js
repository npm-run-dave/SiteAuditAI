"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function DeleteWebsiteButton({ websiteId }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm("Delete this website and all its audit history? This cannot be undone.")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/websites/${websiteId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete website");
      toast.success("Website removed");
      router.refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="ghost" size="sm" onClick={handleDelete} loading={loading} className="text-danger hover:bg-danger-bg">
      <Trash2 className="size-4" />
    </Button>
  );
}
