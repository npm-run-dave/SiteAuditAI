"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Smartphone, Monitor, Zap } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

export function NewAuditForm({ websites, allowDesktop, defaultWebsiteId }) {
  const router = useRouter();
  const [websiteId, setWebsiteId] = useState(defaultWebsiteId || websites[0]?.id || "");
  const [device, setDevice] = useState("mobile");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!websiteId) {
      toast.error("Add a website first");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ websiteId, device }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not run audit");
      toast.success("Audit complete");
      router.push(`/audits/${data.audit.id}`);
    } catch (err) {
      toast.error(err.message);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Website</label>
        <select
          value={websiteId}
          onChange={(e) => setWebsiteId(e.target.value)}
          className="h-10 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none focus:border-brand-blue-500 focus:ring-2 focus:ring-brand-blue-500/15"
        >
          {websites.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name} — {w.url}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Device</label>
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: "mobile", label: "Mobile", icon: Smartphone, enabled: true },
            { id: "both", label: "Mobile + Desktop", icon: Monitor, enabled: allowDesktop },
          ].map(({ id, label, icon: Icon, enabled }) => (
            <button
              type="button"
              key={id}
              disabled={!enabled}
              onClick={() => setDevice(id)}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                device === id
                  ? "border-brand-blue-500 bg-brand-blue-50 text-brand-blue-700"
                  : "border-border text-foreground-muted hover:bg-surface-muted"
              )}
            >
              <Icon className="size-4" />
              {label}
              {!enabled && <span className="ml-auto text-xs">Pro+</span>}
            </button>
          ))}
        </div>
      </div>

      <Button type="submit" loading={loading} size="lg" className="w-full">
        <Zap className="size-4" /> {loading ? "Running audit — this can take up to a minute…" : "Start audit"}
      </Button>
    </form>
  );
}
