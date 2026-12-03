"use client";

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "Do I need to know how to code?",
    a: "No. You only need the address of your site and a description of what stopped working. We handle everything behind the scenes and explain it in plain language.",
  },
  {
    q: "What if I used Lovable or Bolt?",
    a: "That is exactly what we do every day. We know how those tools set up projects, so we can usually fix the problem much faster than a general developer.",
  },
  {
    q: "How long does a repair take?",
    a: "Most diagnosis reports land within a day. Straightforward repairs take two to four days. Urgent requests such as broken checkout are moved to the front.",
  },
  {
    q: "Will you break something that already works?",
    a: "No. We work on a separate copy of your project, show you exactly what changed and only publish after you approve it.",
  },
  {
    q: "Do you need access to my hosting?",
    a: "Only for publishing the fix. We can work from a GitHub link or a ZIP file, and we will walk you through connecting the hosting account when it is time to ship.",
  },
  {
    q: "Can I stop a repair halfway?",
    a: "Yes. You stay in control. If you decide you do not want a fix applied, we stop there and close the request.",
  },
  {
    q: "What if the site is completely down?",
    a: "Send it in anyway with urgent priority. We will tell you what we can recover and what will need to be rebuilt.",
  },
];

export function Faq() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);

  return (
    <section id="faq" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr]">
          <Reveal variant="rise" className="md:sticky md:top-28 md:self-start">
            <SectionHeading
              index="05"
              kicker="Questions"
              title="Answers before you start"
              description="The things founders usually ask us before sending the first request."
            />
          </Reveal>

          <dl className="border-t border-border">
            {FAQS.map((faq, index) => {
              const isOpen = openIndex === index;
              const panelId = `faq-panel-${index}`;
              const buttonId = `faq-trigger-${index}`;

              return (
                <Reveal
                  key={faq.q}
                  as="div"
                  variant="rise"
                  delay={Math.min(index, 4) * 60}
                  className="border-b border-border"
                >
                  <dt>
                    <button
                      type="button"
                      id={buttonId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left text-base font-medium text-fg transition-colors hover:text-accent-signal"
                    >
                      <span>{faq.q}</span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "label-mono grid size-6 shrink-0 place-items-center border border-line transition-all duration-300",
                          isOpen
                            ? "rotate-180 border-accent-signal bg-accent-signal text-accent-ink"
                            : "border-line text-fg-muted",
                        )}
                      >
                        {isOpen ? (
                          <Minus className="size-3" />
                        ) : (
                          <Plus className="size-3" />
                        )}
                      </span>
                    </button>
                  </dt>
                  <dd
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className={cn(
                      "grid transition-all duration-400 ease-out",
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="max-w-2xl pb-5 text-sm leading-relaxed text-muted-foreground">
                        {faq.a}
                      </p>
                    </div>
                  </dd>
                </Reveal>
              );
            })}
          </dl>
        </div>
      </div>
    </section>
  );
}
