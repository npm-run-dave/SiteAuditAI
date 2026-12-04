import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/lib/data/account";
import { DashboardShell } from "@/components/layout/DashboardShell";

export default async function DashboardLayout({ children }) {
  const account = await getCurrentAccount();

  if (!account) {
    redirect("/login");
  }

  return (
    <DashboardShell user={account.user} plan={account.plan}>
      {children}
    </DashboardShell>
  );
}
