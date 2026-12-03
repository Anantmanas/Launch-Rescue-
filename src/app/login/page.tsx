"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { KeyRound, ShieldAlert } from "lucide-react";
import { AuthShell } from "@/components/layout/auth-shell";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  adminDemoLoginAction,
  demoLoginAction,
  loginAction,
} from "@/app/actions/auth-actions";
import { demoCredentials } from "@/lib/mock-data/user";

function LoginForm() {
  const searchParams = useSearchParams();
  const demoMode = searchParams.get("demo") === "1";
  const nextRaw = searchParams.get("next");
  const nextPath =
    nextRaw && nextRaw.startsWith("/") && !nextRaw.startsWith("//")
      ? nextRaw
      : "/dashboard";

  const [state, formAction] = useActionState(loginAction, {});
  const [email, setEmail] = React.useState<string>(demoCredentials.email);
  const [password, setPassword] = React.useState<string>(demoCredentials.password);
  const [fieldErrors, setFieldErrors] = React.useState<{
    email?: string;
    password?: string;
  }>({});

  function validate(): boolean {
    const errors: { email?: string; password?: string } = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (password.length < 4) {
      errors.password = "Enter your password.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to track your repairs and talk to your engineer."
      footer={
        <>
          New here?{" "}
          <Link href="/signup" className="text-accent-signal hover:underline">
            Create an account
          </Link>
          {" · "}
          <Link href="/forgot-password" className="text-accent-signal hover:underline">
            Forgot password
          </Link>
        </>
      }
    >
      {demoMode ? (
        <p className="mb-6 border border-accent-signal/40 bg-accent-signal/10 px-4 py-3 text-sm text-fg">
          <span className="label-mono mr-2 text-accent-signal">Demo</span>
          You are one click away from a fully populated demo account.
        </p>
      ) : null}

      <form
        action={formAction}
        className="space-y-5"
        noValidate
        onSubmit={(event) => {
          if (!validate()) event.preventDefault();
        }}
      >
        <input type="hidden" name="next" value={nextPath} />
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
          />
          {fieldErrors.email ? (
            <p id="email-error" className="text-xs text-destructive">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
          />
          {fieldErrors.password ? (
            <p id="password-error" className="text-xs text-destructive">
              {fieldErrors.password}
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

        <SubmitButton pendingLabel="Signing in…">Log In</SubmitButton>
      </form>

      <div className="my-6 flex items-center gap-4">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <span className="label-mono text-muted-foreground">or</span>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <form action={demoLoginAction}>
          <input type="hidden" name="next" value={nextPath} />
          <Button
            type="submit"
            variant="outline"
            className="h-11 w-full rounded-sm border-line-strong/25 bg-transparent hover:bg-surface-sunken/50 hover:text-fg"
          >
            <KeyRound className="size-4" aria-hidden="true" />
            Demo Founder
          </Button>
        </form>

        <form action={adminDemoLoginAction}>
          <Button
            type="submit"
            variant="outline"
            className="h-11 w-full rounded-sm border-accent-signal/40 bg-transparent hover:bg-accent-signal/10 hover:text-fg"
          >
            <KeyRound className="size-4 text-accent-signal" aria-hidden="true" />
            Admin Console
          </Button>
        </form>
      </div>

      <p className="label-mono mt-3 text-center text-muted-foreground/70">
        Founder: demo@launchrescue.com · demo1234
        <br />
        Admin: admin@launchrescue.com · admin1234
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense>
      <LoginForm />
    </React.Suspense>
  );
}
