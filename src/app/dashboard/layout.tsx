import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ProjectsProvider } from "@/components/providers/projects-provider";
import { getSession } from "@/lib/services/auth";
import { getProjectsForUser } from "@/lib/services/projects";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession();
  if (!user) {
    redirect("/login");
  }

  const initialProjects = await getProjectsForUser(user.id);

  return (
    <ProjectsProvider initialProjects={initialProjects}>
      <DashboardShell user={user}>{children}</DashboardShell>
    </ProjectsProvider>
  );
}
