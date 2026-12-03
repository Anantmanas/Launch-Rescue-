"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Filter } from "lucide-react";
import { TabSwitch } from "@/components/ui/tab-switch";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { BuilderTag, StatusBadge } from "@/components/dashboard/status-badge";
import { useProjects } from "@/components/providers/projects-provider";
import type { Project, ProjectStatus } from "@/lib/types";

type FilterKey = "all" | "active" | "awaiting" | "completed";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "awaiting", label: "Awaiting you" },
  { key: "completed", label: "Completed" },
];

const ACTIVE_STATUSES: ProjectStatus[] = [
  "submitted",
  "awaiting_code_access",
  "repair_in_progress",
];

function matchesFilter(project: Project, filter: FilterKey): boolean {
  if (filter === "all") return true;
  if (filter === "active") return ACTIVE_STATUSES.includes(project.status);
  if (filter === "awaiting") return project.status === "awaiting_approval";
  return project.status === "completed";
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ProjectsPage() {
  const { projects, hydrated } = useProjects();
  const [filter, setFilter] = React.useState<FilterKey>("all");

  const visible = projects.filter((project) => matchesFilter(project, filter));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Projects"
        title="Your repair requests"
        description="Every site you have sent us, with the current stage of each one."
        actions={
          <Button asChild className="h-11 rounded-sm px-5">
            <Link href="/dashboard/new-repair">New Repair</Link>
          </Button>
        }
      />

      <div>
        <span className="label-mono mb-3 flex items-center gap-2 text-muted-foreground">
          <Filter className="size-3.5" aria-hidden="true" />
          Filter
        </span>
        <TabSwitch
          label="Filter projects by status"
          value={filter}
          onChange={setFilter}
          items={FILTERS.map((option) => ({
            value: option.key,
            label: option.label,
            count: projects.filter((project) =>
              matchesFilter(project, option.key),
            ).length,
          }))}
        />
      </div>

      {visible.length === 0 ? (
        <div className="border border-dashed border-border px-6 py-14 text-center">
          <p className="text-base font-medium text-fg">
            Nothing here yet
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            No projects match this filter. Start a new repair and we will take
            a look.
          </p>
          <Button asChild className="mt-5 h-10 rounded-sm">
            <Link href="/dashboard/new-repair">Start New Repair</Link>
          </Button>
        </div>
      ) : (
        <div className="border-t border-border">
          <div className="hidden grid-cols-[2.2fr_1fr_1fr_1.2fr_auto] gap-4 border-b border-border py-3 md:grid">
            <span className="label-mono text-muted-foreground">Project</span>
            <span className="label-mono text-muted-foreground">Builder</span>
            <span className="label-mono text-muted-foreground">Submitted</span>
            <span className="label-mono text-muted-foreground">Status</span>
            <span className="label-mono text-muted-foreground">Open</span>
          </div>

          <ul>
            {visible.map((project) => (
              <li key={project.id}>
                <Link
                  href={`/dashboard/projects/${project.id}`}
                  className="grid grid-cols-1 gap-3 border-b border-border py-5 transition-colors hover:bg-surface-sunken/30 md:grid-cols-[2.2fr_1fr_1fr_1.2fr_auto] md:items-center md:gap-4"
                >
                  <div>
                    <p className="text-base font-semibold tracking-tight text-fg">
                      {project.name}
                    </p>
                    <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                      {project.issueDescription}
                    </p>
                  </div>

                  <div>
                    <BuilderTag builder={project.builder} />
                  </div>

                  <span className="text-sm text-muted-foreground">
                    {formatDate(project.submittedAt)}
                  </span>

                  <div>
                    <StatusBadge status={project.status} />
                  </div>

                  <span className="flex items-center gap-1 text-sm text-fg">
                    View
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!hydrated ? (
        <p className="label-mono text-muted-foreground/60">Syncing changes…</p>
      ) : null}
    </div>
  );
}
