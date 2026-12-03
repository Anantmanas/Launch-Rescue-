import { redirect } from "next/navigation";
import { SupportClient } from "@/components/dashboard/support-client";
import { getSession } from "@/lib/services/auth";
import { getTicketsForUser } from "@/lib/services/support";

export default async function SupportPage() {
  const user = await getSession();
  if (!user) {
    redirect("/login");
  }

  const tickets = await getTicketsForUser(user.id);

  return <SupportClient initialTickets={tickets} />;
}
