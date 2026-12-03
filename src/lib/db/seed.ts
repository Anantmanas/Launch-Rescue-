import { eq } from "drizzle-orm";
import type { AppDatabase } from "@/lib/db/client";
import {
  invoices,
  projects,
  supportTickets,
  ticketMessages,
  timelineEntries,
  users,
} from "@/lib/db/schema";
import { invoices as seededInvoices } from "@/lib/mock-data/billing";
import { seededProjects } from "@/lib/mock-data/projects";
import { seededTickets } from "@/lib/mock-data/support";
import {
  adminCredentials,
  adminUser,
  demoCredentials,
  demoUser,
} from "@/lib/mock-data/user";
import { hashPassword } from "@/lib/services/password";

/** Seeds demo founder, engineer admin, projects, invoices, and tickets once. */
export async function seedDatabase(db: AppDatabase): Promise<void> {
  const existingDemo = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, demoUser.id))
    .limit(1);

  if (existingDemo.length === 0) {
    const now = new Date().toISOString();
    await db
      .insert(users)
      .values({
        id: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
        passwordHash: hashPassword(demoCredentials.password),
        company: demoUser.company,
        role: demoUser.role,
        plan: demoUser.plan,
        notificationsJson: JSON.stringify(demoUser.notifications),
        createdAt: now,
      })
      .onConflictDoNothing();

    for (const project of seededProjects) {
      await db
        .insert(projects)
        .values({
          id: project.id,
          userId: demoUser.id,
          name: project.name,
          builder: project.builder,
          hosting: project.hosting,
          url: project.url,
          status: project.status,
          submittedAt: project.submittedAt,
          updatedAt:
            project.timeline[project.timeline.length - 1]?.timestamp ??
            project.submittedAt,
          issueDescription: project.issueDescription,
          issueTypesJson: JSON.stringify(project.issueTypes),
          attachmentsJson: JSON.stringify(project.attachments),
          accessMethod: project.accessMethod,
          repoUrl: project.repoUrl ?? null,
          zipName: project.zipName ?? null,
          plan: project.plan,
          priority: project.priority,
          diagnosisReport:
            project.id === "prj_folio_studio"
              ? "Fixed-width pricing container overflows viewports under 768px and causes the sticky header to overlap hero content. Onboarding step 3 throws an unhandled null reference when no workspace slug is present."
              : null,
          changesSummary: project.changesSummary ?? null,
          previewUrl:
            project.status === "awaiting_approval"
              ? "https://staging-mindfulapp.launchrescue.dev"
              : null,
        })
        .onConflictDoNothing();

      for (const entry of project.timeline) {
        await db
          .insert(timelineEntries)
          .values({
            id: entry.id,
            projectId: project.id,
            authorRole:
              entry.kind === "submitted" ? "founder" : "engineer",
            kind: entry.kind,
            title: entry.title,
            body: entry.body,
            createdAt: entry.timestamp,
          })
          .onConflictDoNothing();
      }
    }

    for (const inv of seededInvoices) {
      await db
        .insert(invoices)
        .values({
          id: inv.id,
          userId: demoUser.id,
          projectId: null,
          description: inv.description,
          amount: inv.amount,
          status: inv.status,
          createdAt: inv.date,
          paidAt: inv.status === "Paid" ? inv.date : null,
        })
        .onConflictDoNothing();
    }

    for (const tkt of seededTickets) {
      await db
        .insert(supportTickets)
        .values({
          id: tkt.id,
          userId: demoUser.id,
          projectId: null,
          subject: tkt.subject,
          message: tkt.message,
          priority: tkt.priority,
          status: tkt.status,
          createdAt: tkt.createdAt,
          updatedAt: tkt.createdAt,
        })
        .onConflictDoNothing();

      await db
        .insert(ticketMessages)
        .values({
          id: `msg_${tkt.id}_1`,
          ticketId: tkt.id,
          authorId: demoUser.id,
          authorName: demoUser.name,
          authorRole: "founder",
          body: tkt.message,
          createdAt: tkt.createdAt,
        })
        .onConflictDoNothing();
    }
  }

  const existingAdmin = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, adminUser.id))
    .limit(1);

  if (existingAdmin.length === 0) {
    await db
      .insert(users)
      .values({
        id: adminUser.id,
        name: adminUser.name,
        email: adminUser.email,
        passwordHash: hashPassword(adminCredentials.password),
        company: adminUser.company,
        role: adminUser.role,
        plan: adminUser.plan,
        notificationsJson: JSON.stringify(adminUser.notifications),
        createdAt: new Date().toISOString(),
      })
      .onConflictDoNothing();
  }
}
