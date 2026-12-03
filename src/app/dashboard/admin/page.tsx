import { redirect } from "next/navigation";
import { AdminClient } from "@/components/dashboard/admin-client";
import { getSession } from "@/lib/services/auth";
import { getAllProjects } from "@/lib/services/projects";
import { getAllTickets } from "@/lib/services/support";

export default async function AdminPage() {
  const user = await getSession();
  if (!user || user.role !== "admin") {
    redirect("/dashboard");
  }

  const [projects, tickets] = await Promise.all([
    getAllProjects(),
    getAllTickets(),
  ]);

  return <AdminClient initialProjects={projects} initialTickets={tickets} />;
}
