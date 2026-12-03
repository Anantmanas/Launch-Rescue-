import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/landing/section-heading";
import { Github, Globe, PackageOpen } from "lucide-react";

const METHODS = [
  {
    icon: Globe,
    label: "URL Only",
    headline: "Start with the address",
    body: "We look at your live site and write up what is wrong. Nothing else needed to get started.",
    meta: "Diagnosis only · no code access",
  },
  {
    icon: Github,
    label: "GitHub Repo",
    headline: "Share the repository",
    body: "Give us a link with edit permission and we open a branch, make the fix and you approve it.",
    meta: "Needed for most repairs",
  },
  {
    icon: PackageOpen,
    label: "ZIP Upload",
    headline: "Send the project folder",
    body: "No repository? Download your project as a ZIP and upload it here. We will show you how.",
    meta: "Works with every builder",
  },
];

export function AccessMethods() {
  return (
    <section id="access" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <Reveal variant="rise">
          <SectionHeading
            index="03"
            kicker="Access methods"
            title="Three ways to let us in"
            description="Pick what is comfortable. We will guide you through the rest."
          />
        </Reveal>

        <div className="mt-10 grid gap-px border border-border bg-border md:grid-cols-3">
          {METHODS.map((method, index) => (
            <Reveal
              key={method.label}
              as="article"
              variant="rise"
              delay={index * 100}
              className="flex flex-col bg-surface p-6"
            >
              <method.icon className="size-5 text-accent-signal" aria-hidden="true" />
              <p className="label-mono mt-5 text-accent-olive">{method.label}</p>
              <h3 className="mt-2 text-lg font-semibold tracking-tight text-fg">
                {method.headline}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {method.body}
              </p>
              <p className="label-mono mt-6 border-t border-border pt-4 text-muted-foreground/80">
                {method.meta}
              </p>
            </Reveal>
          ))}
        </div>

        <p className="mt-6 text-sm text-muted-foreground">
          Not sure? Start with the URL only — we will ask for what we need once
          we know the problem.
        </p>
      </div>
    </section>
  );
}
