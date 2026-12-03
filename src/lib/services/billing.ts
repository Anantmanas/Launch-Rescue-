import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { invoices, users } from "@/lib/db/schema";
import { getPlanByTier, getPlans } from "@/lib/plans";
import type { Invoice, InvoiceStatus, PlanTier } from "@/lib/types";

export { getPlanByTier, getPlans };

function mapInvoiceRow(row: typeof invoices.$inferSelect): Invoice {
  return {
    id: row.id,
    userId: row.userId,
    projectId: row.projectId,
    date: row.createdAt,
    description: row.description,
    amount: row.amount,
    status: row.status as InvoiceStatus,
    paidAt: row.paidAt,
  };
}

export async function getInvoicesForUser(userId: string): Promise<Invoice[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(invoices)
    .where(eq(invoices.userId, userId))
    .orderBy(desc(invoices.createdAt));
  return rows.map(mapInvoiceRow);
}

export async function getInvoiceByIdForUser(
  invoiceId: string,
  userId: string,
  isAdmin = false,
): Promise<Invoice | null> {
  const db = await getDb();
  const rows = isAdmin
    ? await db.select().from(invoices).where(eq(invoices.id, invoiceId)).limit(1)
    : await db
        .select()
        .from(invoices)
        .where(and(eq(invoices.id, invoiceId), eq(invoices.userId, userId)))
        .limit(1);
  return rows[0] ? mapInvoiceRow(rows[0]) : null;
}

export async function createInvoiceForUser(params: {
  userId: string;
  projectId?: string | null;
  description: string;
  amount: number;
  status?: InvoiceStatus;
  stripeSessionId?: string | null;
}): Promise<Invoice> {
  const db = await getDb();
  const id = `inv_${randomUUID().replace(/-/g, "").slice(0, 8)}`;
  const now = new Date().toISOString();
  const status: InvoiceStatus = params.status ?? "Pending";

  await db.insert(invoices).values({
    id,
    userId: params.userId,
    projectId: params.projectId ?? null,
    description: params.description,
    amount: params.amount,
    status,
    stripeSessionId: params.stripeSessionId ?? null,
    createdAt: now,
    paidAt: status === "Paid" ? now : null,
  });

  const created = await getInvoiceByIdForUser(id, params.userId, true);
  if (!created) {
    throw new Error("Could not create invoice.");
  }
  return created;
}

export async function markInvoicePaidForUser(
  invoiceId: string,
  userId: string,
): Promise<Invoice | null> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db
    .update(invoices)
    .set({ status: "Paid", paidAt: now })
    .where(and(eq(invoices.id, invoiceId), eq(invoices.userId, userId)));
  return getInvoiceByIdForUser(invoiceId, userId);
}

export async function markInvoicePaidByStripeSession(
  stripeSessionId: string,
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db
    .update(invoices)
    .set({ status: "Paid", paidAt: now })
    .where(eq(invoices.stripeSessionId, stripeSessionId));
}

export async function updateUserPlan(
  userId: string,
  tier: PlanTier,
): Promise<void> {
  const db = await getDb();
  await db.update(users).set({ plan: tier }).where(eq(users.id, userId));
}
