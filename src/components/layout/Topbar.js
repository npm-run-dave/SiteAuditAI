"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, ChevronDown, LogOut, Settings, CreditCard } from "lucide-react";
import { logoutAction } from "@/app/(auth)/actions";
import { Badge } from "@/components/ui/Badge";

export function Topbar({ onMenuClick, user, plan }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const initials = (user?.email || "?").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/80 px-4 backdrop-blur sm:px-6">
      <button onClick={onMenuClick} className="text-foreground-muted lg:hidden">
        <Menu className="size-5" />
      </button>
      <div className="hidden lg:block" />

      <div className="flex items-center gap-3">
        <Badge tone="brand" className="hidden sm:inline-flex">
          {plan?.name || "Free"} plan
        </Badge>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-xl border border-border bg-surface px-2 py-1.5 hover:bg-surface-muted"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-brand-blue-100 text-xs font-semibold text-brand-blue-700">
              {initials}
            </span>
            <ChevronDown className="size-4 text-foreground-muted" />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
                <p className="truncate px-3 py-2 text-xs text-foreground-muted">{user?.email}</p>
                <Link
                  href="/settings"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-surface-muted"
                >
                  <Settings className="size-4" /> Settings
                </Link>
                <Link
                  href="/billing"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-surface-muted"
                >
                  <CreditCard className="size-4" /> Billing
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-danger-bg"
                  >
                    <LogOut className="size-4" /> Log out
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
