import Link from "next/link";
import { ArrowRight, Check, CircleDot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";

const MOTIF_STAGES = [
  { code: "01", label: "Request logged", state: "done" },
  { code: "02", label: "Site inspected", state: "done" },
  { code: "03", label: "Fault isolated", state: "active" },
  { code: "04", label: "Repair applied", state: "pending" },
  { code: "05", label: "Shipped", state: "pending" },
] as const;

export function HeroMotif() {
  return (
    <div className="relative overflow-hidden border border-line-strong/20 bg-panel text-panel-fg">
      <div className="grid-overlay-dark absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="relative p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-panel-fg/15 pb-4">
          <span className="label-mono text-panel-fg/50">Repair Log</span>
          <span className="label-mono flex items-center gap-2 text-accent-signal">
            <CircleDot className="size-3" aria-hidden="true" />
            In progress
          </span>
        </div>

        <ol className="mt-6 space-y-4">
          {MOTIF_STAGES.map((stage) => (
            <li key={stage.code} className="flex items-start gap-4">
              <span className="label-mono mt-0.5 w-6 shrink-0 text-panel-fg/35">
                {stage.code}
              </span>
              <span className="flex-1 border-b border-panel-fg/10 pb-3 text-sm">
                {stage.label}
              </span>
              <span className="mt-1 shrink-0">
                {stage.state === "done" ? (
                  <Check className="size-4 text-accent-signal" aria-hidden="true" />
                ) : stage.state === "active" ? (
                  <span
                    className="block size-2.5 animate-pulse bg-accent-signal"
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className="block size-2.5 border border-panel-fg/25"
                    aria-hidden="true"
                  />
                )}
                <span className="sr-only">
                  {stage.state === "done"
                    ? "Done"
                    : stage.state === "active"
                      ? "In progress"
                      : "Not started"}
                </span>
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-6 grid grid-cols-2 gap-px bg-panel-fg/15 text-center">
          <div className="bg-panel px-3 py-4">
            <p className="label-mono text-panel-fg/45">Avg. reply</p>
            <p className="mt-1 text-xl font-semibold tracking-tight">4h</p>
          </div>
          <div className="bg-panel px-3 py-4">
            <p className="label-mono text-panel-fg/45">Fixed in 2026</p>
            <p className="mt-1 text-xl font-semibold tracking-tight">1,284</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-[1.15fr_0.85fr] md:items-center md:py-24">
        <div>
          <Reveal variant="fade" delay={60}>
            <p className="label-mono text-fg-muted">
              Website repair for AI builders
            </p>
          </Reveal>

          <Reveal variant="rise" delay={140}>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-fg sm:text-5xl md:text-6xl">
              Your site broke.
              <br />
              We fix it.
            </h1>
          </Reveal>

          <Reveal variant="rise" delay={230}>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
              Built on Lovable, Bolt, v0 or Cursor and now it will not load?
              Send us the URL and a short description. We take it from there.
            </p>
          </Reveal>

          <Reveal variant="rise" delay={320}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-sm px-7 text-base"
              >
                <Link href="/signup">
                  Start Diagnosis
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-sm px-7 text-base"
              >
                <Link href="/login?demo=1">See Demo</Link>
              </Button>
            </div>
          </Reveal>

          <Reveal variant="fade" delay={420}>
            <p className="label-mono mt-8 text-muted-foreground/70">
              No code knowledge needed · Free diagnosis review
            </p>
          </Reveal>
        </div>

        <Reveal variant="right" delay={200}>
          <HeroMotif />
        </Reveal>
      </div>
    </section>
  );
}
