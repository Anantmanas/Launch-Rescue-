"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { invoices } from "@/lib/db/schema";
import { getPlanByTier } from "@/lib/plans";
import { getSession, getUserById } from "@/lib/services/auth";
import {
  createInvoiceForUser,
  getInvoiceByIdForUser,
  markInvoicePaidForUser,
  updateUserPlan,
} from "@/lib/services/billing";
import type { Invoice, PlanTier, User } from "@/lib/types";

interface CheckoutResult {
  checkoutUrl?: string;
  user?: User;
  invoice?: Invoice;
  error?: string;
}

const VALID_PLANS = new Set<PlanTier>(["diagnosis", "guided_repair", "retainer"]);

function canUseSandboxBilling(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_SANDBOX_BILLING === "true"
  );
}

async function createStripeCheckoutSession(params: {
  amountCents: number;
  description: string;
  customerEmail: string;
  mode: "payment" | "subscription";
  metadata: Record<string, string>;
}): Promise<{ id?: string; url?: string } | null> {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) return null;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:4000";
  const body = new URLSearchParams();
  body.set("mode", params.mode);
  body.set("customer_email", params.customerEmail);
  body.set("success_url", `${appUrl}/dashboard/billing?checkout=success`);
  body.set("cancel_url", `${appUrl}/dashboard/billing?checkout=cancelled`);
  body.set("line_items[0][quantity]", "1");
  body.set("line_items[0][price_data][currency]", "usd");
  body.set("line_items[0][price_data][unit_amount]", String(params.amountCents));
  body.set("line_items[0][price_data][product_data][name]", params.description);
  if (params.mode === "subscription") {
    body.set("line_items[0][price_data][recurring][interval]", "month");
  }
  for (const [k, v] of Object.entries(params.metadata)) {
    body.set(`metadata[${k}]`, v);
  }

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Stripe checkout failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as { id?: string; url?: string };
}

export async function switchPlanAction(
  tier: PlanTier,
): Promise<CheckoutResult> {
  const user = await getSession();
  if (!user) return { error: "Please sign in first." };

  if (!VALID_PLANS.has(tier)) {
    return { error: "Invalid plan selected." };
  }

  const plan = getPlanByTier(tier);
  if (user.plan === tier) {
    return { error: `You are already on the ${plan.name} plan.` };
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (stripeKey) {
    const pendingInvoice = await createInvoiceForUser({
      userId: user.id,
      description: `Plan upgrade — ${plan.name}`,
      amount: plan.price,
      status: "Pending",
    });
    const session = await createStripeCheckoutSession({
      amountCents: plan.price * 100,
      description: `Launch Rescue — ${plan.name}`,
      customerEmail: user.email,
      mode: tier === "retainer" ? "subscription" : "payment",
      metadata: {
        userId: user.id,
        invoiceId: pendingInvoice.id,
        planTier: tier,
      },
    });
    if (session?.url) {
      if (session.id) {
        const db = await getDb();
        await db
          .update(invoices)
          .set({ stripeSessionId: session.id })
          .where(eq(invoices.id, pendingInvoice.id));
      }
      return { checkoutUrl: session.url };
    }
    return { error: "Unable to initiate Stripe checkout." };
  }

  if (!canUseSandboxBilling()) {
    return { error: "Billing checkout is not configured yet. Contact support." };
  }

  await updateUserPlan(user.id, tier);
  const invoice = await createInvoiceForUser({
    userId: user.id,
    description: `Plan switched — ${plan.name}`,
    amount: plan.price,
    status: "Paid",
  });

  const updatedUser = await getUserById(user.id);
  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/billing");
  return { user: updatedUser ?? undefined, invoice };
}

export async function payInvoiceAction(
  invoiceId: string,
): Promise<CheckoutResult> {
  const user = await getSession();
  if (!user) return { error: "Please sign in first." };

  const invoice = await getInvoiceByIdForUser(invoiceId, user.id);
  if (!invoice) return { error: "Invoice not found." };
  if (invoice.status === "Paid") {
    return { invoice };
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (stripeKey && invoice.amount > 0) {
    const session = await createStripeCheckoutSession({
      amountCents: invoice.amount * 100,
      description: invoice.description,
      customerEmail: user.email,
      mode: "payment",
      metadata: {
        userId: user.id,
        invoiceId: invoice.id,
      },
    });
    if (session?.url) {
      if (session.id) {
        const db = await getDb();
        await db
          .update(invoices)
          .set({ stripeSessionId: session.id })
          .where(eq(invoices.id, invoice.id));
      }
      return { checkoutUrl: session.url };
    }
    return { error: "Unable to initiate Stripe checkout." };
  }

  if (invoice.amount > 0 && !canUseSandboxBilling()) {
    return { error: "Payment processor is not configured yet. Contact support." };
  }

  const paid = await markInvoicePaidForUser(invoiceId, user.id);
  revalidatePath("/dashboard/billing");
  return { invoice: paid ?? undefined };
}
