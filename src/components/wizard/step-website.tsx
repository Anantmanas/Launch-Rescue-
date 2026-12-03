"use client";

import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BUILDERS,
  HOSTING_PLATFORMS,
  type Builder,
  type HostingPlatform,
} from "@/lib/types";
import type { WizardState } from "@/components/wizard/types";

interface StepWebsiteProps {
  state: WizardState;
  errors: Record<string, string>;
  onChange: (payload: Partial<WizardState>) => void;
}

export function StepWebsite({ state, errors, onChange }: StepWebsiteProps) {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Label htmlFor="projectName">Project name (optional)</Label>
        <Input
          id="projectName"
          name="projectName"
          type="text"
          placeholder="e.g. Acme Launch Site"
          value={state.projectName}
          onChange={(event) => onChange({ projectName: event.target.value })}
        />
        <p className="text-xs text-muted-foreground">
          Leave blank to name it automatically from your website address.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="url">Website URL</Label>
        <Input
          id="url"
          name="url"
          type="text"
          inputMode="url"
          placeholder="https://yoursite.com"
          value={state.url}
          onChange={(event) => onChange({ url: event.target.value })}
          aria-invalid={Boolean(errors.url)}
          aria-describedby={errors.url ? "url-error" : "url-hint"}
        />
        {errors.url ? (
          <p id="url-error" className="text-xs text-destructive">
            {errors.url}
          </p>
        ) : (
          <p id="url-hint" className="text-xs text-muted-foreground">
            The live address of the site that is not working.
          </p>
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="builder">AI builder used</Label>
          <Select
            value={state.builder || undefined}
            onValueChange={(value) =>
              onChange({ builder: value as Builder })
            }
          >
            <SelectTrigger id="builder" aria-invalid={Boolean(errors.builder)}>
              <SelectValue placeholder="Choose a tool" />
            </SelectTrigger>
            <SelectContent>
              {BUILDERS.map((builder) => (
                <SelectItem key={builder} value={builder}>
                  {builder}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.builder ? (
            <p className="text-xs text-destructive">{errors.builder}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="hosting">Hosting platform</Label>
          <Select
            value={state.hosting || undefined}
            onValueChange={(value) =>
              onChange({ hosting: value as HostingPlatform })
            }
          >
            <SelectTrigger id="hosting" aria-invalid={Boolean(errors.hosting)}>
              <SelectValue placeholder="Choose a host" />
            </SelectTrigger>
            <SelectContent>
              {HOSTING_PLATFORMS.map((hosting) => (
                <SelectItem key={hosting} value={hosting}>
                  {hosting}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.hosting ? (
            <p className="text-xs text-destructive">{errors.hosting}</p>
          ) : null}
        </div>
      </div>

      <p className="border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">
        Not sure which tool you used? Pick Other and we will work it out from
        your site.
      </p>
    </div>
  );
}
