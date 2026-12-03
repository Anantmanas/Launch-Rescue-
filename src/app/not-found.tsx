import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-6 py-16">
      <div className="w-full max-w-md border border-border bg-surface-raised p-8">
        <p className="label-mono text-accent-olive">404 · Not found</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-fg">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The page you asked for does not exist or has moved.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild className="h-10 rounded-sm px-5">
            <Link href="/">Back Home</Link>
          </Button>
          <Button asChild variant="outline" className="h-10 rounded-sm px-5">
            <Link href="/dashboard">Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
