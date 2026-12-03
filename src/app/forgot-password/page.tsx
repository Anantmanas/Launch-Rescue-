"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { AuthShell } from "@/components/layout/auth-shell";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPasswordAction } from "@/app/actions/auth-actions";

export default function ForgotPasswordPage() {
  const [state, formAction] = useActionState(forgotPasswordAction, {});
  const [email, setEmail] = React.useState("");
  const [fieldError, setFieldError] = React.useState<string | undefined>();

  function validate(): boolean {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldError("Enter a valid email address.");
      return false;
    }
    setFieldError(undefined);
    return true;
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email you signed up with and we will send a reset link."
      footer={
        <>
          Remembered it?{" "}
          <Link href="/login" className="text-accent-signal hover:underline">
            Back to login
          </Link>
        </>
      }
    >
      {state.success ? (
        <div className="border border-accent-olive/40 bg-accent-olive/5 px-4 py-5">
          <MailCheck className="size-5 text-accent-olive" aria-hidden="true" />
          <p className="mt-3 text-sm leading-relaxed text-fg">{state.success}</p>
          {state.devResetPath ? (
            <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
              Dev preview:{" "}
              <Link
                href={state.devResetPath}
                className="text-accent-signal underline"
              >
                Open reset link
              </Link>
            </p>
          ) : null}
          <Link
            href="/login"
            className="label-mono mt-4 inline-block text-accent-signal hover:underline"
          >
            Back to login
          </Link>
        </div>
      ) : (
        <form
          action={formAction}
          className="space-y-5"
          noValidate
          onSubmit={(event) => {
            if (!validate()) event.preventDefault();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldError)}
            />
            {fieldError ? (
              <p className="text-xs text-destructive">{fieldError}</p>
            ) : null}
          </div>

          {state.error ? (
            <p
              role="alert"
              className="border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {state.error}
            </p>
          ) : null}

          <SubmitButton pendingLabel="Sending link…">Send Reset Link</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
