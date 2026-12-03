"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[app:error]", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-6 py-16">
      <div className="w-full max-w-md border border-border bg-surface-raised p-8">
        <p className="label-mono text-accent-signal">Something went wrong</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-fg">
          We hit an unexpected error
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Try reloading this view. If the issue keeps happening, open a support
          ticket and share reference{" "}
          <span className="label-mono text-fg">
            {error.digest ?? "unavailable"}
          </span>
          .
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={reset} className="h-10 rounded-sm px-5">
            Try Again
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-10 rounded-sm px-5"
          >
            <Link href="/">Go Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
