import { CircleDot, CheckCircle2, Clock, Hourglass, Wrench } from "lucide-react";
import { STATUS_LABELS, type ProjectStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<
  ProjectStatus,
  { className: string; icon: typeof CircleDot }
> = {
  submitted: {
    className: "border-line-strong/30 bg-transparent text-fg/75",
    icon: Clock,
  },
  awaiting_code_access: {
    className: "border-accent-signal/60 bg-accent-signal/10 text-accent-signal",
    icon: Hourglass,
  },
  repair_in_progress: {
    className: "border-accent-olive/60 bg-accent-olive/12 text-accent-olive",
    icon: Wrench,
  },
  awaiting_approval: {
    className: "border-panel bg-panel text-panel-fg",
    icon: CircleDot,
  },
  completed: {
    className: "border-accent-olive bg-accent-olive/20 text-accent-olive",
    icon: CheckCircle2,
  },
};

interface StatusBadgeProps {
  status: ProjectStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];
  const Icon = style.icon;

  return (
    <span
      className={cn(
        "label-mono inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-1 text-[0.6875rem]",
        style.className,
        className,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}

interface BuilderTagProps {
  builder: string;
  className?: string;
}

export function BuilderTag({ builder, className }: BuilderTagProps) {
  return (
    <span
      className={cn(
        "label-mono inline-flex items-center gap-1.5 rounded-sm border border-line-strong/25 px-2 py-1 text-[0.6875rem] text-fg/70",
        className,
      )}
    >
      <span className="size-1.5 bg-accent-signal" aria-hidden="true" />
      {builder}
    </span>
  );
}
