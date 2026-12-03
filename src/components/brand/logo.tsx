import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  inverted?: boolean;
  href?: string;
}

export function Logo({ className, inverted = false, href = "/" }: LogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className="grid size-6 place-items-center bg-accent-signal"
      >
        <span className="block size-2 border border-panel-fg" />
      </span>
      <span className="label-mono text-[0.75rem] font-semibold tracking-[0.22em]">
        <span className={inverted ? "text-panel-fg" : "text-fg"}>Launch</span>
        <span className={inverted ? "text-accent-signal" : "text-accent-signal"}>/</span>
        <span className={inverted ? "text-panel-fg/60" : "text-fg-muted"}>
          Rescue
        </span>
      </span>
    </span>
  );

  return (
    <Link href={href} aria-label="Launch Rescue home" className="inline-flex">
      {content}
    </Link>
  );
}
