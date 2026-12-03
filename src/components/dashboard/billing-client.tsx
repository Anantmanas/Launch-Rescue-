"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, CreditCard, Download, Receipt } from "lucide-react";
import { toast } from "sonner";
import { payInvoiceAction, switchPlanAction } from "@/app/actions/billing-actions";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { useAuth } from "@/components/providers/auth-provider";
import { getPlanByTier, getPlans } from "@/lib/plans";
import { PLAN_LABELS, type Invoice, type PlanTier } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BillingClientProps {
  initialPlan: PlanTier;
  initialInvoices: Invoice[];
}

export function BillingClient({
  initialPlan,
  initialInvoices,
}: BillingClientProps) {
  const router = useRouter();
  const { user, setUser } = useAuth();
  const [invoiceOverride, setInvoiceOverride] = React.useState<{
    base: Invoice[];
    items: Invoice[];
  } | null>(null);
  const [showPlanPicker, setShowPlanPicker] = React.useState(false);
  const [busyTier, setBusyTier] = React.useState<PlanTier | null>(null);
  const [payingId, setPayingId] = React.useState<string | null>(null);

  const activeTier = user?.plan ?? initialPlan;
  const invoices =
    invoiceOverride && invoiceOverride.base === initialInvoices
      ? invoiceOverride.items
      : initialInvoices;

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("checkout");
    if (status === "success") {
      toast.success("Payment completed. Your billing details are updated.");
    } else if (status === "cancelled") {
      toast("Checkout cancelled.");
    }
  }, []);

  const plan = getPlanByTier(activeTier);
  const plans = getPlans();

  async function handleSwitchPlan(tier: PlanTier) {
    setBusyTier(tier);
    try {
      const result = await switchPlanAction(tier);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      if (result.user) {
        setUser(result.user);
      }
      if (result.invoice) {
        setInvoiceOverride({
          base: initialInvoices,
          items: [result.invoice, ...invoices],
        });
      }
      setShowPlanPicker(false);
      toast.success(`Switched to ${PLAN_LABELS[tier]}.`);
      router.refresh();
    } finally {
      setBusyTier(null);
    }
  }

  async function handlePayInvoice(invoiceId: string) {
    setPayingId(invoiceId);
    try {
      const result = await payInvoiceAction(invoiceId);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      if (result.invoice) {
        setInvoiceOverride({
          base: initialInvoices,
          items: invoices.map((item) =>
            item.id === invoiceId ? result.invoice! : item,
          ),
        });
      }
      toast.success(`Invoice ${invoiceId} paid.`);
      router.refresh();
    } finally {
      setPayingId(null);
    }
  }

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Billing"
        title="Plan and invoices"
        description="What you are paying for and what you have paid so far."
        actions={
          <Button
            className="h-11 rounded-sm px-5"
            onClick={() => setShowPlanPicker((open) => !open)}
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
            {showPlanPicker ? "Close Plans" : "Change Plan"}
          </Button>
        }
      />

      {showPlanPicker ? (
        <section
          aria-label="Choose a plan"
          className="grid gap-px border border-border bg-border lg:grid-cols-3"
        >
          {plans.map((candidate) => {
            const isCurrent = candidate.tier === activeTier;
            return (
              <div
                key={candidate.tier}
                className="flex flex-col justify-between bg-surface p-6"
              >
                <div>
                  <p className="label-mono text-muted-foreground">
                    {candidate.cadence}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-fg">
                    {candidate.name}
                  </h3>
                  <p className="mt-1 text-2xl font-semibold text-fg">
                    ${candidate.price}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {candidate.summary}
                  </p>
                </div>
                <Button
                  className="mt-6 h-10 w-full rounded-sm"
                  variant={isCurrent ? "outline" : "default"}
                  disabled={isCurrent || busyTier !== null}
                  onClick={() => handleSwitchPlan(candidate.tier)}
                >
                  {isCurrent
                    ? "Current Plan"
                    : busyTier === candidate.tier
                      ? "Updating…"
                      : `Select ${candidate.name}`}
                </Button>
              </div>
            );
          })}
        </section>
      ) : null}

      <section aria-label="Current plan">
        <div className="grid gap-px border border-border bg-border lg:grid-cols-[1fr_1.2fr]">
          <div className="bg-panel px-6 py-8 text-panel-fg">
            <p className="label-mono text-accent-signal">Current plan</p>
            <h3 className="mt-4 text-3xl font-semibold tracking-tight">
              {plan.name}
            </h3>
            <p className="mt-2 text-sm text-panel-fg/70">{plan.summary}</p>
            <p className="mt-6 flex items-baseline gap-2">
              <span className="text-4xl font-semibold tracking-tight">
                ${plan.price}
              </span>
              <span className="text-sm text-panel-fg/60">{plan.cadence}</span>
            </p>
          </div>

          <div className="bg-surface px-6 py-8">
            <p className="label-mono text-muted-foreground">What is included</p>
            <ul className="mt-4 space-y-3">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-accent-olive"
                    aria-hidden="true"
                  />
                  <span className="text-sm text-fg/85">{feature}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-border pt-5">
              <p className="label-mono text-muted-foreground">Other plans</p>
              <ul className="mt-3 space-y-2">
                {plans
                  .filter((candidate) => candidate.tier !== plan.tier)
                  .map((candidate) => (
                    <li
                      key={candidate.tier}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-fg/85">
                        {PLAN_LABELS[candidate.tier]}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="label-mono text-muted-foreground">
                          ${candidate.price} {candidate.cadence}
                        </span>
                        <button
                          type="button"
                          disabled={busyTier !== null}
                          onClick={() => handleSwitchPlan(candidate.tier)}
                          className="label-mono text-accent-signal hover:underline disabled:opacity-50"
                        >
                          Switch
                        </button>
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Invoices">
        <div className="border-b border-border pb-4">
          <h3 className="text-lg font-semibold tracking-tight text-fg">
            Invoice history
          </h3>
        </div>

        {invoices.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">
            No invoices yet. Invoices appear here when you submit a repair or
            switch plans.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className="label-mono py-3 text-muted-foreground">
                    Invoice
                  </th>
                  <th scope="col" className="label-mono py-3 text-muted-foreground">
                    Date
                  </th>
                  <th scope="col" className="label-mono py-3 text-muted-foreground">
                    Description
                  </th>
                  <th scope="col" className="label-mono py-3 text-muted-foreground">
                    Amount
                  </th>
                  <th scope="col" className="label-mono py-3 text-muted-foreground">
                    Status
                  </th>
                  <th scope="col" className="label-mono py-3 text-right text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-border">
                    <td className="label-mono py-4 text-fg">{invoice.id}</td>
                    <td className="py-4 text-sm text-muted-foreground">
                      {new Date(invoice.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-4 text-sm text-fg">{invoice.description}</td>
                    <td className="py-4 text-sm text-fg">${invoice.amount}</td>
                    <td className="py-4">
                      <span
                        className={cn(
                          "label-mono inline-flex rounded-sm border px-2 py-1 text-[0.6875rem]",
                          invoice.status === "Paid"
                            ? "border-accent-olive/60 bg-accent-olive/12 text-accent-olive"
                            : "border-accent-signal/60 bg-accent-signal/10 text-accent-signal",
                        )}
                      >
                        {invoice.status}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {invoice.status === "Pending" ? (
                          <Button
                            size="sm"
                            disabled={payingId === invoice.id}
                            onClick={() => handlePayInvoice(invoice.id)}
                            className="h-8 rounded-sm px-3 text-xs"
                          >
                            <CreditCard className="size-3.5" aria-hidden="true" />
                            {payingId === invoice.id ? "Paying…" : "Pay Now"}
                          </Button>
                        ) : null}
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-fg"
                        >
                          <a
                            href={`/api/invoices/${invoice.id}`}
                            download={`launchrescue-${invoice.id}.html`}
                          >
                            <Download className="size-4" aria-hidden="true" />
                            <span className="sr-only">
                              Download invoice {invoice.id}
                            </span>
                          </a>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Receipt className="size-3.5" aria-hidden="true" />
          Payments are handled securely. Download any receipt as HTML/PDF at any
          time.
        </p>
      </section>
    </div>
  );
}
