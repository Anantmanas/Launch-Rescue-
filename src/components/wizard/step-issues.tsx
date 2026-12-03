"use client";

import * as React from "react";
import { Paperclip, X } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ISSUE_TYPES } from "@/lib/types";
import type { WizardState } from "@/components/wizard/types";
import { cn } from "@/lib/utils";

interface StepIssuesProps {
  state: WizardState;
  errors: Record<string, string>;
  attachmentFiles: File[];
  onChange: (payload: Partial<WizardState>) => void;
  onToggleIssue: (issue: (typeof ISSUE_TYPES)[number]["value"]) => void;
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (index: number) => void;
}

export function StepIssues({
  state,
  errors,
  attachmentFiles,
  onChange,
  onToggleIssue,
  onAddFiles,
  onRemoveFile,
}: StepIssuesProps) {
  function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    if (picked.length > 0) {
      onAddFiles(picked);
    }
    event.target.value = "";
  }

  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="label-mono text-muted-foreground">
          What is broken?
        </legend>
        <div className="mt-4 flex flex-wrap gap-2">
          {ISSUE_TYPES.map((issue) => {
            const active = state.issueTypes.includes(issue.value);
            return (
              <button
                key={issue.value}
                type="button"
                role="checkbox"
                aria-checked={active}
                onClick={() => onToggleIssue(issue.value)}
                className={cn(
                  "label-mono rounded-sm border px-3 py-2 transition-colors",
                  active
                    ? "border-accent-signal bg-accent-signal/12 text-accent-signal"
                    : "border-border bg-transparent text-fg/75 hover:border-line-strong/40",
                )}
              >
                {issue.label}
              </button>
            );
          })}
        </div>
        {errors.issueTypes ? (
          <p className="mt-3 text-xs text-destructive">{errors.issueTypes}</p>
        ) : null}
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="description">Describe the problem</Label>
        <Textarea
          id="description"
          name="description"
          rows={6}
          placeholder="Tell us what happened and when it started."
          value={state.description}
          onChange={(event) => onChange({ description: event.target.value })}
          aria-invalid={Boolean(errors.description)}
        />
        <div className="flex items-center justify-between">
          {errors.description ? (
            <p className="text-xs text-destructive">{errors.description}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              What you saw, and what you expected instead.
            </p>
          )}
          <p className="label-mono text-muted-foreground/70">
            {state.description.trim().length} / 20 min
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="attachments">Screenshots</Label>
        <input
          id="attachments"
          name="attachments"
          type="file"
          multiple
          accept="image/*,.pdf"
          onChange={handleFiles}
          className="block w-full cursor-pointer rounded-sm border border-input bg-transparent text-sm file:mr-4 file:cursor-pointer file:border-0 file:bg-panel file:px-4 file:py-2.5 file:text-panel-fg hover:file:bg-panel/90"
        />
        {attachmentFiles.length > 0 ? (
          <ul className="mt-2 space-y-1.5">
            {attachmentFiles.map((file, index) => (
              <li
                key={`${file.name}-${file.size}-${index}`}
                className="flex items-center justify-between gap-2 border border-border px-3 py-1.5 text-sm text-fg/85"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Paperclip
                    className="size-3.5 shrink-0 text-accent-olive"
                    aria-hidden="true"
                  />
                  <span className="truncate">{file.name}</span>
                  <span className="label-mono shrink-0 text-muted-foreground/70">
                    {Math.max(1, Math.round(file.size / 1024))} KB
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveFile(index)}
                  aria-label={`Remove ${file.name}`}
                  className="text-muted-foreground transition-colors hover:text-destructive"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">
            Optional, up to 10 MB per image or PDF. A picture speeds things up.
          </p>
        )}
      </div>

      <fieldset>
        <legend className="label-mono text-muted-foreground">Priority</legend>
        <div className="mt-4 grid gap-px border border-border bg-border sm:grid-cols-2">
          {(["standard", "urgent"] as const).map((priority) => {
            const active = state.priority === priority;
            return (
              <button
                key={priority}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange({ priority })}
                className={cn(
                  "p-4 text-left transition-colors",
                  active
                    ? "bg-panel text-panel-fg"
                    : "bg-surface text-fg hover:bg-surface-sunken/40",
                )}
              >
                <span className="label-mono block text-[0.6875rem]">
                  {priority === "standard" ? "Standard" : "Urgent"}
                </span>
                <span
                  className={cn(
                    "mt-1.5 block text-sm leading-relaxed",
                    active ? "text-panel-fg/75" : "text-muted-foreground",
                  )}
                >
                  {priority === "standard"
                    ? "Normal queue. Report within one day."
                    : "Moved to the front. For checkout and sign-in outages."}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
