import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/landing/section-heading";

const BUILDERS = [
  {
    name: "Lovable",
    note: "Prompt-built React apps",
    tag: "LV",
  },
  { name: "Bolt", note: "Browser IDE projects", tag: "BL" },
  { name: "v0", note: "Vercel component builder", tag: "V0" },
  { name: "Cursor", note: "Editor-made products", tag: "CU" },
  { name: "Emergent", note: "Full-stack app builder", tag: "EM" },
];

export function SupportedBuilders() {
  return (
    <section id="builders" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <Reveal variant="rise">
          <SectionHeading
            index="01"
            kicker="Supported builders"
            title="Built with one of these? We fix it."
            description="We work inside the projects these tools produce, so we know where their usual breakages hide."
          />
        </Reveal>

        <ul className="mt-10 grid grid-cols-2 gap-px border border-border bg-border md:grid-cols-5">
          {BUILDERS.map((builder, index) => (
            <Reveal
              key={builder.name}
              as="li"
              variant="rise"
              delay={index * 80}
              className="flex flex-col gap-4 bg-surface px-5 py-7 transition-colors hover:bg-surface-sunken/40"
            >
              <span
                aria-hidden="true"
                className="label-mono grid size-9 place-items-center border border-line-strong/25 text-fg"
              >
                {builder.tag}
              </span>
              <span>
                <span className="block text-lg font-semibold tracking-tight text-fg">
                  {builder.name}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                  {builder.note}
                </span>
              </span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
