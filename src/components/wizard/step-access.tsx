"use client";

import * as React from "react";
import { Github, Globe, PackageOpen } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AccessMethod, Builder } from "@/lib/types";
import type { WizardState } from "@/components/wizard/types";
import { cn } from "@/lib/utils";

interface StepAccessProps {
  state: WizardState;
  errors: Record<string, string>;
  onChange: (payload: Partial<WizardState>) => void;
  onZipFileChange: (file: File | null) => void;
}

const METHODS: {
  value: AccessMethod;
  label: string;
  body: string;
  icon: typeof Globe;
}[] = [
  {
    value: "URL",
    label: "URL Only",
    body: "Start with diagnosis, no code needed yet",
    icon: Globe,
  },
  {
    value: "GitHub",
    label: "GitHub Repo",
    body: "Share a repository link with edit access",
    icon: Github,
  },
  {
    value: "ZIP",
    label: "ZIP Upload",
    body: "Send us the project folder as a ZIP",
    icon: PackageOpen,
  },
];

const EXPORT_GUIDE: Record<Builder, string[]> = {
  Lovable: [
    "Open your project in Lovable.",
    "Use the GitHub button in the top bar and choose Connect to GitHub.",
    "Come back here and paste the repository link.",
  ],
  Bolt: [
    "Open your project in Bolt.",
    "Choose Push to GitHub and create a new repository.",
    "Copy the repository link into the field above.",
  ],
  v0: [
    "Open your project in v0.",
    "Choose Download and unzip the file on your computer.",
    "Upload that ZIP file here.",
  ],
  Cursor: [
    "Find your project folder on your computer.",
    "Right click the folder and choose Compress to ZIP.",
    "Upload that ZIP file here.",
  ],
  Emergent: [
    "Open your project in Emergent.",
    "Choose Export project and download the ZIP.",
    "Upload that ZIP file here.",
  ],
  Other: [
    "Find the project folder on your computer.",
    "Compress the folder into a ZIP file.",
    "Upload that ZIP file here.",
  ],
};

export function StepAccess({
  state,
  errors,
  onChange,
  onZipFileChange,
}: StepAccessProps) {
  const guide = EXPORT_GUIDE[state.builder === "" ? "Other" : state.builder];

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    onZipFileChange(file);
    onChange({ zipName: file ? file.name : "" });
  }

  return (
    <div className="space-y-8">
      <div role="radiogroup" aria-label="Code access method" className="grid gap-px border border-border bg-border sm:grid-cols-3">
        {METHODS.map((method) => {
          const active = state.accessMethod === method.value;
          return (
            <button
              key={method.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() =>
                onChange({
                  accessMethod: method.value,
                  ...(state.planManual
                    ? {}
                    : {
                        plan:
                          method.value === "URL" ? "diagnosis" : "guided_repair",
                      }),
                })
              }
              className={cn(
                "flex flex-col items-start gap-3 p-5 text-left transition-colors",
                active
                  ? "bg-panel text-panel-fg"
                  : "bg-surface text-fg hover:bg-surface-sunken/40",
              )}
            >
              <method.icon
                className={cn("size-5", active ? "text-accent-signal" : "text-accent-olive")}
                aria-hidden="true"
              />
              <span className="text-base font-semibold tracking-tight">
                {method.label}
              </span>
              <span
                className={cn(
                  "text-sm leading-relaxed",
                  active ? "text-panel-fg/70" : "text-muted-foreground",
                )}
              >
                {method.body}
              </span>
            </button>
          );
        })}
      </div>

      {state.accessMethod === "GitHub" ? (
        <div className="space-y-2">
          <Label htmlFor="repoUrl">Repository link</Label>
          <Input
            id="repoUrl"
            name="repoUrl"
            placeholder="https://github.com/yourname/yourproject"
            value={state.repoUrl}
            onChange={(event) => onChange({ repoUrl: event.target.value })}
            aria-invalid={Boolean(errors.repoUrl)}
          />
          {errors.repoUrl ? (
            <p className="text-xs text-destructive">{errors.repoUrl}</p>
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Give us a link with edit permission. You keep full control and can
              remove access whenever you like.
            </p>
          )}
        </div>
      ) : null}

      {state.accessMethod === "ZIP" ? (
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="zipFile">Project folder</Label>
            <input
              id="zipFile"
              name="zipFile"
              type="file"
              accept=".zip,application/zip"
              onChange={handleFile}
              aria-invalid={Boolean(errors.zipName)}
              className="block w-full cursor-pointer rounded-sm border border-input bg-transparent text-sm file:mr-4 file:cursor-pointer file:border-0 file:bg-panel file:px-4 file:py-2.5 file:text-panel-fg hover:file:bg-panel/90"
            />
            {errors.zipName ? (
              <p className="text-xs text-destructive">{errors.zipName}</p>
            ) : state.zipName ? (
              <p className="text-xs text-accent-olive">
                Ready to send: {state.zipName}
              </p>
            ) : null}
          </div>

          <div className="border border-border bg-surface-sunken/30 p-5">
            <p className="label-mono text-accent-olive">How to export</p>
            <ol className="mt-3 space-y-2">
              {guide.map((line, index) => (
                <li key={line} className="flex gap-3 text-sm text-fg/85">
                  <span className="label-mono pt-0.5 text-accent-signal">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}

      <p className="border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">
        Not sure? Start with URL Only — we will guide you from there.
      </p>
    </div>
  );
}
