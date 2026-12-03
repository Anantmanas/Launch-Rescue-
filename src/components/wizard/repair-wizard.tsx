"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StepWebsite } from "@/components/wizard/step-website";
import { StepAccess } from "@/components/wizard/step-access";
import { StepIssues } from "@/components/wizard/step-issues";
import { StepReview } from "@/components/wizard/step-review";
import {
  initialWizardState,
  validateStep,
  WIZARD_STEPS,
  wizardReducer,
  type WizardState,
} from "@/components/wizard/types";
import { createRepairAction } from "@/app/actions/project-actions";
import { useAuth } from "@/components/providers/auth-provider";
import { useProjects } from "@/components/providers/projects-provider";
import type { PlanTier } from "@/lib/types";
import { cn } from "@/lib/utils";

const DRAFT_PREFIX = "launchrescue.wizard.v2";

export function RepairWizard() {
  const router = useRouter();
  const { user } = useAuth();
  const { prependProject } = useProjects();
  const [state, dispatch] = React.useReducer(wizardReducer, initialWizardState);
  const [zipFile, setZipFile] = React.useState<File | null>(null);
  const [attachmentFiles, setAttachmentFiles] = React.useState<File[]>([]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [draftLoaded, setDraftLoaded] = React.useState(false);

  const draftKey = user ? `${DRAFT_PREFIX}.${user.id}` : DRAFT_PREFIX;

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey);
      const params = new URLSearchParams(window.location.search);
      const planParam = params.get("plan") as PlanTier | null;
      const validPlan =
        planParam === "diagnosis" ||
        planParam === "guided_repair" ||
        planParam === "retainer"
          ? planParam
          : null;

      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WizardState>;
        dispatch({
          type: "hydrate",
          payload: {
            ...initialWizardState,
            ...parsed,
            // Files cannot survive reload in localStorage; clear zipName so user re-picks it.
            zipName: "",
            attachments: [],
            ...(validPlan ? { plan: validPlan, planManual: true } : {}),
          },
        });
      } else if (validPlan) {
        dispatch({
          type: "set",
          payload: { plan: validPlan, planManual: true },
        });
      }
    } catch {
      /* ignore corrupted draft */
    } finally {
      setDraftLoaded(true);
    }
  }, [draftKey]);

  React.useEffect(() => {
    if (!draftLoaded) return;
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(state));
    } catch {
      /* storage unavailable */
    }
  }, [draftKey, draftLoaded, state]);

  function set(payload: Partial<WizardState>) {
    dispatch({ type: "set", payload });
  }

  function goNext() {
    const stepErrors = validateStep(state.step, state);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) {
      toast.error("Check the highlighted fields.");
      return;
    }
    dispatch({ type: "setStep", payload: Math.min(state.step + 1, 4) });
    setErrors({});
  }

  function goBack() {
    dispatch({ type: "setStep", payload: Math.max(state.step - 1, 1) });
    setErrors({});
  }

  function clearDraft() {
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      /* ignore */
    }
    setZipFile(null);
    setAttachmentFiles([]);
    dispatch({ type: "reset" });
    setErrors({});
  }

  async function submit() {
    const stepErrors = validateStep(4, state);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) {
      toast.error("Please accept the terms to submit.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("name", state.projectName);
      formData.set("url", state.url);
      formData.set("builder", state.builder === "" ? "Other" : state.builder);
      formData.set("hosting", state.hosting === "" ? "Unknown" : state.hosting);
      formData.set("accessMethod", state.accessMethod);
      formData.set("repoUrl", state.repoUrl);
      formData.set("issueTypes", JSON.stringify(state.issueTypes));
      formData.set("issueDescription", state.description);
      formData.set("priority", state.priority);
      formData.set("plan", state.plan);

      if (state.accessMethod === "ZIP" && zipFile) {
        formData.set("zipFile", zipFile);
      }
      for (const file of attachmentFiles) {
        formData.append("attachments", file);
      }

      const result = await createRepairAction(formData);
      if (result.error || !result.project) {
        toast.error(result.error ?? "Could not submit your repair request.");
        return;
      }

      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        /* ignore */
      }
      prependProject(result.project);
      toast.success("Repair request submitted.");
      router.push(`/dashboard/projects/${result.project.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
      <nav aria-label="Form progress" className="lg:sticky lg:top-24 lg:self-start">
        <div className="flex items-center justify-between">
          <p className="label-mono text-muted-foreground">Progress</p>
          <button
            type="button"
            onClick={clearDraft}
            className="label-mono text-muted-foreground/70 transition-colors hover:text-accent-signal"
          >
            Reset
          </button>
        </div>
        <ol className="mt-4 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0 lg:overflow-visible">
          {WIZARD_STEPS.map((step) => {
            const current = state.step === step.number;
            const done = state.step > step.number;
            return (
              <li key={step.number} className="flex items-center lg:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    if (step.number < state.step) {
                      dispatch({ type: "setStep", payload: step.number });
                      setErrors({});
                    }
                  }}
                  disabled={step.number > state.step}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-sm px-2 py-2 text-left transition-colors lg:w-full",
                    current && "bg-surface-sunken/50",
                    step.number > state.step && "opacity-45",
                  )}
                >
                  <span
                    className={cn(
                      "label-mono grid size-7 shrink-0 place-items-center border",
                      done
                        ? "border-accent-olive bg-accent-olive/15 text-accent-olive"
                        : current
                          ? "border-accent-signal bg-accent-signal/12 text-accent-signal"
                          : "border-border text-muted-foreground",
                    )}
                  >
                    {done ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      String(step.number).padStart(2, "0")
                    )}
                  </span>
                  <span className="whitespace-nowrap text-sm">
                    <span
                      className={cn(
                        "hidden sm:inline",
                        current ? "font-medium text-fg" : "text-muted-foreground",
                      )}
                    >
                      {step.title}
                    </span>
                    <span className="text-muted-foreground sm:hidden">
                      {step.short}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div>
        <div className="border-b border-border pb-5">
          <p className="label-mono text-accent-signal">
            Step {String(state.step).padStart(2, "0")} of 04
          </p>
          <h3 className="mt-3 text-2xl font-semibold tracking-tight text-fg">
            {WIZARD_STEPS[state.step - 1].title}
          </h3>
        </div>

        <div className="mt-8">
          {state.step === 1 ? (
            <StepWebsite state={state} errors={errors} onChange={set} />
          ) : null}
          {state.step === 2 ? (
            <StepAccess
              state={state}
              errors={errors}
              onChange={set}
              onZipFileChange={setZipFile}
            />
          ) : null}
          {state.step === 3 ? (
            <StepIssues
              state={state}
              errors={errors}
              attachmentFiles={attachmentFiles}
              onChange={set}
              onToggleIssue={(issue) =>
                dispatch({ type: "toggleIssue", payload: issue })
              }
              onAddFiles={(files) => {
                setAttachmentFiles((prev) => [...prev, ...files]);
                set({
                  attachments: [
                    ...state.attachments,
                    ...files.map((file) => file.name),
                  ],
                });
              }}
              onRemoveFile={(index) => {
                setAttachmentFiles((prev) => prev.filter((_, i) => i !== index));
                set({
                  attachments: state.attachments.filter((_, i) => i !== index),
                });
              }}
            />
          ) : null}
          {state.step === 4 ? (
            <StepReview
              state={state}
              errors={errors}
              attachmentFiles={attachmentFiles}
              onChange={set}
            />
          ) : null}
        </div>

        <div className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-6">
          <Button
            type="button"
            variant="ghost"
            onClick={goBack}
            disabled={state.step === 1}
            className="text-muted-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back
          </Button>

          {state.step < 4 ? (
            <Button
              type="button"
              onClick={goNext}
              className="h-11 rounded-sm px-6"
            >
              Continue
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={submit}
              disabled={submitting}
              className="h-11 rounded-sm px-6"
            >
              {submitting ? "Submitting…" : "Submit Repair Request"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
