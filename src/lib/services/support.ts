import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { projects, supportTickets, ticketMessages, users } from "@/lib/db/schema";
import { mapUserRow } from "@/lib/services/auth";
import { notifyUser } from "@/lib/services/notifications";
import type {
  SupportTicket,
  TicketMessage,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "@/lib/types";

async function hydrateTickets(
  rows: (typeof supportTickets.$inferSelect)[],
): Promise<SupportTicket[]> {
  if (rows.length === 0) return [];
  const db = await getDb();
  const ticketIds = rows.map((row) => row.id);
  const projectIds = rows
    .map((row) => row.projectId)
    .filter((id): id is string => Boolean(id));

  const [msgRows, projectRows] = await Promise.all([
    db
      .select()
      .from(ticketMessages)
      .where(inArray(ticketMessages.ticketId, ticketIds))
      .orderBy(asc(ticketMessages.createdAt)),
    projectIds.length > 0
      ? db
          .select({ id: projects.id, name: projects.name })
          .from(projects)
          .where(inArray(projects.id, projectIds))
      : Promise.resolve([]),
  ]);

  const projectNames = new Map(projectRows.map((p) => [p.id, p.name]));
  const messagesByTicket = new Map<string, TicketMessage[]>();
  for (const msg of msgRows) {
    const list = messagesByTicket.get(msg.ticketId) ?? [];
    list.push({
      id: msg.id,
      ticketId: msg.ticketId,
      authorId: msg.authorId,
      authorName: msg.authorName,
      authorRole: msg.authorRole === "admin" ? "admin" : "founder",
      body: msg.body,
      createdAt: msg.createdAt,
    });
    messagesByTicket.set(msg.ticketId, list);
  }

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    projectId: row.projectId,
    projectName: row.projectId ? projectNames.get(row.projectId) ?? null : null,
    subject: row.subject,
    message: row.message,
    priority: row.priority as TicketPriority,
    status: row.status as TicketStatus,
    createdAt: row.createdAt,
    messages: messagesByTicket.get(row.id) ?? [],
  }));
}

export async function getTicketsForUser(
  userId: string,
): Promise<SupportTicket[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.userId, userId))
    .orderBy(desc(supportTickets.updatedAt));
  return hydrateTickets(rows);
}

export async function getAllTickets(): Promise<
  (SupportTicket & { ownerName?: string; ownerEmail?: string })[]
> {
  const db = await getDb();
  const [rows, userRows] = await Promise.all([
    db.select().from(supportTickets).orderBy(desc(supportTickets.updatedAt)),
    db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users),
  ]);
  const userMap = new Map(userRows.map((u) => [u.id, u]));
  const hydrated = await hydrateTickets(rows);
  return hydrated.map((ticket) => {
    const owner = ticket.userId ? userMap.get(ticket.userId) : undefined;
    return {
      ...ticket,
      ownerName: owner?.name,
      ownerEmail: owner?.email,
    };
  });
}

export async function createTicketForUser(input: {
  userId: string;
  authorName: string;
  subject: string;
  message: string;
  priority: TicketPriority;
  projectId?: string | null;
}): Promise<SupportTicket> {
  const db = await getDb();
  const id = `tkt_${randomUUID().replace(/-/g, "").slice(0, 8)}`;
  const now = new Date().toISOString();

  await db.insert(supportTickets).values({
    id,
    userId: input.userId,
    projectId: input.projectId || null,
    subject: input.subject.trim(),
    message: input.message.trim(),
    priority: input.priority,
    status: "Open",
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(ticketMessages).values({
    id: `msg_${randomUUID().replace(/-/g, "").slice(0, 10)}`,
    ticketId: id,
    authorId: input.userId,
    authorName: input.authorName,
    authorRole: "founder",
    body: input.message.trim(),
    createdAt: now,
  });

  const created = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.id, id))
    .limit(1);
  const hydrated = await hydrateTickets(created);
  return hydrated[0];
}

export async function replyToTicket(params: {
  ticketId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
}): Promise<SupportTicket | null> {
  const db = await getDb();
  const rows =
    params.authorRole === "admin"
      ? await db
          .select()
          .from(supportTickets)
          .where(eq(supportTickets.id, params.ticketId))
          .limit(1)
      : await db
          .select()
          .from(supportTickets)
          .where(
            and(
              eq(supportTickets.id, params.ticketId),
              eq(supportTickets.userId, params.authorId),
            ),
          )
          .limit(1);

  const ticket = rows[0];
  if (!ticket) return null;

  const now = new Date().toISOString();
  await db.insert(ticketMessages).values({
    id: `msg_${randomUUID().replace(/-/g, "").slice(0, 10)}`,
    ticketId: params.ticketId,
    authorId: params.authorId,
    authorName: params.authorName,
    authorRole: params.authorRole,
    body: params.body.trim(),
    createdAt: now,
  });

  await db
    .update(supportTickets)
    .set({
      updatedAt: now,
      status: params.authorRole === "founder" ? "Open" : ticket.status,
    })
    .where(eq(supportTickets.id, params.ticketId));

  if (params.authorRole === "admin") {
    const ownerRows = await db
      .select()
      .from(users)
      .where(eq(users.id, ticket.userId))
      .limit(1);
    if (ownerRows[0]) {
      await notifyUser({
        user: mapUserRow(ownerRows[0]),
        event: "ticketReply",
        subject: `Reply on ticket ${ticket.id}: ${ticket.subject}`,
        body: params.body.trim(),
      });
    }
  }

  const updated = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.id, params.ticketId))
    .limit(1);
  const hydrated = await hydrateTickets(updated);
  return hydrated[0] ?? null;
}

export async function setTicketStatus(params: {
  ticketId: string;
  userId: string;
  isAdmin: boolean;
  status: TicketStatus;
}): Promise<SupportTicket | null> {
  const db = await getDb();
  const now = new Date().toISOString();
  if (params.isAdmin) {
    await db
      .update(supportTickets)
      .set({ status: params.status, updatedAt: now })
      .where(eq(supportTickets.id, params.ticketId));
  } else {
    await db
      .update(supportTickets)
      .set({ status: params.status, updatedAt: now })
      .where(
        and(
          eq(supportTickets.id, params.ticketId),
          eq(supportTickets.userId, params.userId),
        ),
      );
  }

  const rows = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.id, params.ticketId))
    .limit(1);
  const hydrated = await hydrateTickets(rows);
  return hydrated[0] ?? null;
}
