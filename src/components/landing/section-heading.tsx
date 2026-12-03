import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  index: string;
  kicker: string;
  title: string;
  description?: string;
  className?: string;
}

export function SectionHeading({
  index,
  kicker,
  title,
  description,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <div className="flex items-center gap-3">
        <span className="label-mono text-accent-signal">{index}</span>
        <span className="h-px w-8 bg-border" aria-hidden="true" />
        <span className="label-mono text-fg-muted">{kicker}</span>
      </div>
      <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-fg sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
