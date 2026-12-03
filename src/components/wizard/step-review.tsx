"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { getPlans } from "@/lib/plans";
import { ISSUE_TYPES, PLAN_LABELS } from "@/lib/types";
import type { WizardState } from "@/components/wizard/types";
import { cn } from "@/lib/utils";

interface StepReviewProps {
  state: WizardState;
  errors: Record<string, string>;
  attachmentFiles: File[];
  onChange: (payload: Partial<WizardState>) => void;
}

export function StepReview({
  state,
  errors,
  attachmentFiles,
  onChange,
}: StepReviewProps) {
  const plans = getPlans();
  const needsAccessReminder =
    state.accessMethod === "URL" && state.plan !== "diagnosis";

  const summary: { label: string; value: string }[] = [
    ...(state.projectName.trim()
      ? [{ label: "Project name", value: state.projectName.trim() }]
      : []),
    { label: "Website", value: state.url || "—" },
    { label: "Builder", value: state.builder || "—" },
    { label: "Hosting", value: state.hosting || "—" },
    {
      label: "Code access",
      value:
        state.accessMethod === "GitHub"
          ? `GitHub — ${state.repoUrl || "no link yet"}`
          : state.accessMethod === "ZIP"
            ? `ZIP — ${state.zipName || "no file yet"}`
            : "URL only",
    },
    {
      label: "Problem types",
      value:
        state.issueTypes
          .map(
            (type) =>
              ISSUE_TYPES.find((issue) => issue.value === type)?.label ?? type,
          )
          .join(", ") || "—",
    },
    { label: "Description", value: state.description || "—" },
    {
      label: "Priority",
      value: state.priority === "urgent" ? "Urgent" : "Standard",
    },
    {
      label: "Attachments",
      value:
        attachmentFiles.length > 0
          ? attachmentFiles.map((file) => file.name).join(", ")
          : "None",
    },
  ];

  return (
    <div className="space-y-8">
      <section aria-label="Request summary">
        <h3 className="label-mono text-muted-foreground">Request summary</h3>
        <dl className="mt-4 border-t border-border">
          {summary.map((row) => (
            <div
              key={row.label}
              className="grid gap-1 border-b border-border py-3 sm:grid-cols-[180px_1fr] sm:gap-6"
            >
              <dt className="label-mono pt-0.5 text-muted-foreground">
                {row.label}
              </dt>
              <dd className="break-words text-sm leading-relaxed text-fg">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <fieldset>
        <legend className="label-mono text-muted-foreground">
          Service level
        </legend>
        <div className="mt-4 grid gap-px border border-border bg-border sm:grid-cols-3">
          {plans.map((plan) => {
            const active = state.plan === plan.tier;
            return (
              <button
                key={plan.tier}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange({ plan: plan.tier, planManual: true })}
                className={cn(
                  "flex flex-col p-4 text-left transition-colors",
                  active
                    ? "bg-panel text-panel-fg"
                    : "bg-surface text-fg hover:bg-surface-sunken/40",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold tracking-tight">
                    {PLAN_LABELS[plan.tier]}
                  </span>
                  {active ? (
                    <Check
                      className="size-4 text-accent-signal"
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
                <span
                  className={cn(
                    "mt-2 text-sm",
                    active ? "text-panel-fg/75" : "text-muted-foreground",
                  )}
                >
                  ${plan.price} {plan.cadence}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Chosen automatically based on the access method you picked. Change it
          if you would like a different level of support.
        </p>
        {needsAccessReminder ? (
          <p className="mt-2 border border-accent-signal/40 bg-accent-signal/8 px-3 py-2 text-xs text-fg">
            You picked {PLAN_LABELS[state.plan]} with URL-only access. We will
            diagnose your site first and ask for GitHub or ZIP access before
            applying the repair.
          </p>
        ) : null}
      </fieldset>

      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <Checkbox
            id="terms"
            checked={state.terms}
            onCheckedChange={(checked) =>
              onChange({ terms: checked === true })
            }
            aria-invalid={Boolean(errors.terms)}
          />
          <Label
            htmlFor="terms"
            className="text-sm font-normal leading-relaxed text-fg/80"
          >
            I confirm I own this project and give Launch Rescue permission to
            work on a copy of the code to fix the issue.
          </Label>
        </div>
        {errors.terms ? (
          <p className="text-xs text-destructive">{errors.terms}</p>
        ) : null}
      </div>
    </div>
  );
}
