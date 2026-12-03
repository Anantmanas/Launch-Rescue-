import Link from "next/link";
import { Check } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/landing/section-heading";
import { Button } from "@/components/ui/button";
import { getPlans } from "@/lib/plans";
import { cn } from "@/lib/utils";

export function Pricing() {
  const plans = getPlans();

  return (
    <section id="pricing" className="border-b border-border bg-surface-sunken/25">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <Reveal variant="rise">
          <SectionHeading
            index="04"
            kicker="Pricing"
            title="Pay for the help you need"
            description="Start with a one-off diagnosis, or keep us on call while you launch."
          />
        </Reveal>

        <div className="mt-10 grid gap-px border border-border bg-border lg:grid-cols-3">
          {plans.map((plan, index) => {
            const featured = plan.tier === "guided_repair";
            return (
              <Reveal
                key={plan.tier}
                as="article"
                variant="rise"
                delay={index * 110}
                className={cn(
                  "flex flex-col p-6",
                  featured ? "bg-panel text-panel-fg" : "bg-surface text-fg",
                )}
              >
                <div className="flex items-baseline justify-between">
                  <h3
                    className={cn(
                      "text-lg font-semibold tracking-tight",
                      featured ? "text-panel-fg" : "text-fg",
                    )}
                  >
                    {plan.name}
                  </h3>
                  {featured ? (
                    <span className="label-mono bg-accent-signal px-2 py-1 text-accent-ink">
                      Popular
                    </span>
                  ) : null}
                </div>

                <p
                  className={cn(
                    "mt-3 min-h-10 text-sm leading-relaxed",
                    featured ? "text-panel-fg/70" : "text-muted-foreground",
                  )}
                >
                  {plan.summary}
                </p>

                <p className="mt-6 flex items-baseline gap-2">
                  <span
                    className={cn(
                      "text-4xl font-semibold tracking-tight",
                      featured ? "text-panel-fg" : "text-fg",
                    )}
                  >
                    ${plan.price}
                  </span>
                  <span
                    className={cn(
                      "text-sm",
                      featured ? "text-panel-fg/60" : "text-muted-foreground",
                    )}
                  >
                    {plan.cadence}
                  </span>
                </p>

                <ul
                  className={cn(
                    "mt-6 flex-1 space-y-3 border-t pt-6",
                    featured ? "border-panel-fg/20" : "border-border",
                  )}
                >
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check
                        className={cn(
                          "mt-0.5 size-4 shrink-0",
                          featured ? "text-accent-signal" : "text-accent-olive",
                        )}
                        aria-hidden="true"
                      />
                      <span
                        className={cn(
                          "text-sm",
                          featured ? "text-panel-fg/85" : "text-fg/80",
                        )}
                      >
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <Button
                  asChild
                  className={cn(
                    "mt-8 h-11 w-full rounded-sm",
                    featured
                      ? "bg-accent-signal text-accent-ink hover:bg-accent-signal/90"
                      : "border-line-strong/25 bg-transparent hover:bg-surface-sunken/50 hover:text-fg",
                  )}
                  variant={featured ? "default" : "outline"}
                >
                  <Link href={`/signup?plan=${plan.tier}`}>Get Started</Link>
                </Button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
