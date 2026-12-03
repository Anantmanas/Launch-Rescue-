import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  markInvoicePaidForUser,
  updateUserPlan,
} from "@/lib/services/billing";
import type { PlanTier } from "@/lib/types";

const MAX_WEBHOOK_AGE_SECONDS = 300;

export function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((segment) => {
      const [k, v] = segment.split("=");
      return [k?.trim(), v?.trim()];
    }),
  ) as { t?: string; v1?: string };

  if (!parts.t || !parts.v1) return false;
  const timestamp = Number(parts.t);
  if (
    !Number.isFinite(timestamp) ||
    Math.abs(nowSeconds - timestamp) > MAX_WEBHOOK_AGE_SECONDS
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${parts.t}.${payload}`, "utf8")
    .digest("hex");

  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(parts.v1, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook secret is not configured." },
      { status: 501 },
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!verifyStripeSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      type: string;
      data?: {
        object?: {
          payment_status?: string;
          metadata?: {
            userId?: string;
            invoiceId?: string;
            planTier?: string;
          };
        };
      };
    };

    if (event.type === "checkout.session.completed") {
      const sessionObj = event.data?.object;
      const meta = sessionObj?.metadata;
      const isPaid =
        sessionObj?.payment_status === "paid" ||
        sessionObj?.payment_status === "no_payment_required";

      if (isPaid && meta?.userId && meta?.invoiceId) {
        await markInvoicePaidForUser(meta.invoiceId, meta.userId);
      }
      if (
        isPaid &&
        meta?.userId &&
        (meta.planTier === "diagnosis" ||
          meta.planTier === "guided_repair" ||
          meta.planTier === "retainer")
      ) {
        await updateUserPlan(meta.userId, meta.planTier as PlanTier);
      }
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Malformed payload" }, { status: 400 });
  }
}
