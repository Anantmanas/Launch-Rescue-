"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/services/auth";
import { getProjectByIdForUser } from "@/lib/services/projects";
import {
  createTicketForUser,
  replyToTicket,
  setTicketStatus,
} from "@/lib/services/support";
import type {
  SupportTicket,
  TicketPriority,
  TicketStatus,
} from "@/lib/types";

const VALID_PRIORITIES = new Set<TicketPriority>(["low", "normal", "high"]);
const VALID_STATUSES = new Set<TicketStatus>(["Open", "Resolved"]);

export async function createSupportTicketAction(input: {
  subject: string;
  message: string;
  priority: TicketPriority;
  projectId?: string | null;
}): Promise<{ ticket?: SupportTicket; error?: string }> {
  const user = await getSession();
  if (!user) return { error: "Please sign in first." };

  const subject = typeof input.subject === "string" ? input.subject.trim() : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";
  const priority: TicketPriority = VALID_PRIORITIES.has(input.priority)
    ? input.priority
    : "normal";

  if (subject.length < 4 || subject.length > 160) {
    return { error: "Give your ticket a short subject (4–160 characters)." };
  }
  if (message.length < 15 || message.length > 4000) {
    return { error: "Tell us a little more (15–4000 characters)." };
  }

  let verifiedProjectId: string | null = null;
  if (input.projectId) {
    const owned = await getProjectByIdForUser(
      input.projectId,
      user.id,
      user.role === "admin",
    );
    if (!owned) {
      return { error: "Selected project was not found." };
    }
    verifiedProjectId = owned.id;
  }

  const ticket = await createTicketForUser({
    userId: user.id,
    authorName: user.name,
    subject,
    message,
    priority,
    projectId: verifiedProjectId,
  });

  revalidatePath("/dashboard/support");
  revalidatePath("/dashboard/admin");
  return { ticket };
}

export async function replySupportTicketAction(
  ticketId: string,
  body: string,
): Promise<{ ticket?: SupportTicket; error?: string }> {
  const user = await getSession();
  if (!user) return { error: "Please sign in first." };

  if (typeof body !== "string" || body.trim().length < 2) {
    return { error: "Enter a message before sending." };
  }

  const updated = await replyToTicket({
    ticketId,
    authorId: user.id,
    authorName: user.name,
    authorRole: user.role,
    body: body.slice(0, 4000),
  });

  if (!updated) return { error: "Ticket not found." };

  revalidatePath("/dashboard/support");
  revalidatePath("/dashboard/admin");
  return { ticket: updated };
}

export async function toggleTicketStatusAction(
  ticketId: string,
  status: TicketStatus,
): Promise<{ ticket?: SupportTicket; error?: string }> {
  const user = await getSession();
  if (!user) return { error: "Please sign in first." };

  if (!VALID_STATUSES.has(status)) {
    return { error: "Invalid ticket status." };
  }

  const updated = await setTicketStatus({
    ticketId,
    userId: user.id,
    isAdmin: user.role === "admin",
    status,
  });

  if (!updated) return { error: "Ticket not found." };

  revalidatePath("/dashboard/support");
  revalidatePath("/dashboard/admin");
  return { ticket: updated };
}
