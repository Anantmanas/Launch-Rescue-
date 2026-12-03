"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { AuthShell } from "@/components/layout/auth-shell";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordAction } from "@/app/actions/auth-actions";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [state, formAction] = useActionState(resetPasswordAction, {});
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (password.length < 8) {
      errors.password = "Use at least 8 characters.";
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Enter a new password with at least 8 characters."
      footer={
        <>
          Back to{" "}
          <Link href="/login" className="text-accent-signal hover:underline">
            log in
          </Link>
        </>
      }
    >
      {state.success ? (
        <div className="border border-accent-olive/40 bg-accent-olive/5 px-4 py-5">
          <CheckCircle2 className="size-5 text-accent-olive" aria-hidden="true" />
          <p className="mt-3 text-sm leading-relaxed text-fg">{state.success}</p>
          <Link
            href="/login"
            className="label-mono mt-4 inline-block text-accent-signal hover:underline"
          >
            Go to login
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
          <input type="hidden" name="token" value={token} />

          <div className="space-y-2">
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password ? (
              <p className="text-xs text-destructive">{fieldErrors.password}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
            />
            {fieldErrors.confirmPassword ? (
              <p className="text-xs text-destructive">
                {fieldErrors.confirmPassword}
              </p>
            ) : null}
          </div>

          {state.error ? (
            <p
              role="alert"
              className="flex items-start gap-2 border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {state.error}
            </p>
          ) : null}

          <SubmitButton pendingLabel="Updating…">Update Password</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense>
      <ResetPasswordForm />
    </React.Suspense>
  );
}
