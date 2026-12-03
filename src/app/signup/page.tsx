"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { ShieldAlert } from "lucide-react";
import { AuthShell } from "@/components/layout/auth-shell";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signupAction } from "@/app/actions/auth-actions";

function SignupForm() {
  const searchParams = useSearchParams();
  const chosen = searchParams.get("plan");
  const plan =
    chosen === "diagnosis" ||
    chosen === "guided_repair" ||
    chosen === "retainer"
      ? chosen
      : "";

  const [state, formAction] = useActionState(signupAction, {});
  const [values, setValues] = React.useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = React.useState<
    Record<string, string>
  >({});

  function update(key: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (values.name.trim().length < 2) {
      errors.name = "Tell us your name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (values.password.length < 8) {
      errors.password = "Use at least 8 characters.";
    }
    if (values.password !== values.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start with a diagnosis. No card needed to get your first report."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-accent-signal hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form
        action={formAction}
        className="space-y-5"
        noValidate
        onSubmit={(event) => {
          if (!validate()) event.preventDefault();
        }}
      >
        <input type="hidden" name="plan" value={plan} />
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
          />
          {fieldErrors.name ? (
            <p className="text-xs text-destructive">{fieldErrors.name}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => update("email", event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email ? (
            <p className="text-xs text-destructive">{fieldErrors.email}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={(event) => update("password", event.target.value)}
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
            value={values.confirmPassword}
            onChange={(event) =>
              update("confirmPassword", event.target.value)
            }
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
          />
          {fieldErrors.confirmPassword ? (
            <p className="text-xs text-destructive">{fieldErrors.confirmPassword}</p>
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

        <SubmitButton pendingLabel="Creating account…">
          Create Account
        </SubmitButton>
      </form>
    </AuthShell>
  );
}

export default function SignupPage() {
  return (
    <React.Suspense>
      <SignupForm />
    </React.Suspense>
  );
}
