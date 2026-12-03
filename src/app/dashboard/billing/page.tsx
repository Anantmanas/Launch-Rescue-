import { redirect } from "next/navigation";
import { BillingClient } from "@/components/dashboard/billing-client";
import { getSession } from "@/lib/services/auth";
import { getInvoicesForUser } from "@/lib/services/billing";

export default async function BillingPage() {
  const user = await getSession();
  if (!user) {
    redirect("/login");
  }

  const invoices = await getInvoicesForUser(user.id);

  return <BillingClient initialPlan={user.plan} initialInvoices={invoices} />;
}
