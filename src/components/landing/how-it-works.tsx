import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/landing/section-heading";
import { Link2, Search, Wrench } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Submit URL",
    body: "Send the address of the broken site and describe what stopped working.",
    icon: Link2,
  },
  {
    number: "02",
    title: "We Diagnose",
    body: "We open the site, find the cause and write it down in plain language.",
    icon: Search,
  },
  {
    number: "03",
    title: "You Approve & We Repair",
    body: "You approve the plan, we fix the code and ship it back to your hosting.",
    icon: Wrench,
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-b border-border bg-surface-sunken/25">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <div className="grid gap-10 md:grid-cols-[0.9fr_1.1fr]">
          <Reveal variant="rise">
            <SectionHeading
              index="02"
              kicker="How it works"
              title="Three steps. No jargon."
              description="You never have to read code, open a terminal or explain what a build step is."
            />
          </Reveal>

          <ol className="space-y-px">
            {STEPS.map((step, index) => (
              <Reveal
                key={step.number}
                as="li"
                variant="right"
                delay={index * 110}
                className="flex gap-5 border-t border-border bg-surface py-6 last:border-b"
              >
                <span className="label-mono shrink-0 pt-1 text-accent-signal">
                  {step.number}
                </span>
                <div className="flex-1">
                  <div className="flex items-center gap-2.5">
                    <step.icon
                      className="size-4 text-accent-olive"
                      aria-hidden="true"
                    />
                    <h3 className="text-lg font-semibold tracking-tight text-fg">
                      {step.title}
                    </h3>
                  </div>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
