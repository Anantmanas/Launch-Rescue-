"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[dashboard:error]", error);
  }, [error]);

  return (
    <div className="border border-border bg-surface-raised p-8">
      <p className="label-mono text-accent-signal">Dashboard error</p>
      <h2 className="mt-3 text-xl font-semibold tracking-tight text-fg">
        Could not load this view
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Your saved repairs and account data are safe. Try again or return to
        the overview.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={reset} className="h-10 rounded-sm px-5">
          Try Again
        </Button>
        <Button asChild variant="outline" className="h-10 rounded-sm px-5">
          <Link href="/dashboard">Overview</Link>
        </Button>
      </div>
    </div>
  );
}
