"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { useAuth } from "@/components/providers/auth-provider";
import { useProjects } from "@/components/providers/projects-provider";
import { cn } from "@/lib/utils";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const { projects } = useProjects();

  const firstName = user?.name.split(" ")[0] ?? "there";

  const stats = React.useMemo(() => {
    const active = projects.filter(
      (project) =>
        project.status === "repair_in_progress" ||
        project.status === "awaiting_code_access" ||
        project.status === "submitted",
    ).length;
    const awaitingApproval = projects.filter(
      (project) => project.status === "awaiting_approval",
    ).length;
    const completed = projects.filter(
      (project) => project.status === "completed",
    ).length;
    return [
      { label: "Total Projects", value: projects.length, tone: "ink" },
      { label: "Active Repairs", value: active, tone: "signal" },
      { label: "Awaiting Approval", value: awaitingApproval, tone: "olive" },
      { label: "Completed", value: completed, tone: "stone" },
    ];
  }, [projects]);

  const activity = React.useMemo(() => {
    return projects
      .flatMap((project) =>
        project.timeline.map((entry) => ({ project, entry })),
      )
      .sort(
        (a, b) =>
          new Date(b.entry.timestamp).getTime() -
          new Date(a.entry.timestamp).getTime(),
      )
      .slice(0, 4);
  }, [projects]);

  const needsAttention = projects.filter(
    (project) => project.status === "awaiting_approval",
  );

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Overview"
        title={`Good to see you, ${firstName}`}
        description="Here is where every repair request stands right now."
        actions={
          <Button asChild className="h-11 rounded-sm px-5">
            <Link href="/dashboard/new-repair">
              <Wrench className="size-4" aria-hidden="true" />
              Start New Repair
            </Link>
          </Button>
        }
      />

      <section aria-label="Repair statistics">
        <ul className="grid grid-cols-2 gap-px border border-border bg-border lg:grid-cols-4">
          {stats.map((stat) => (
            <li key={stat.label} className="bg-surface px-5 py-6">
              <p className="label-mono text-muted-foreground">{stat.label}</p>
              <p
                className={cn(
                  "mt-3 text-4xl font-semibold tracking-tight",
                  stat.tone === "signal" && "text-accent-signal",
                  stat.tone === "olive" && "text-accent-olive",
                  stat.tone === "stone" && "text-fg/60",
                  stat.tone === "ink" && "text-fg",
                )}
              >
                {stat.value}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {needsAttention.length > 0 ? (
        <section
          aria-label="Needs your approval"
          className="border border-accent-signal/40 bg-accent-signal/8 px-5 py-5"
        >
          <p className="label-mono text-accent-signal">Action needed</p>
          <p className="mt-2 text-sm leading-relaxed text-fg">
            {needsAttention[0].name} has a fix ready. Review it and approve the
            deploy when you are happy.
          </p>
          <Button asChild size="sm" className="mt-4 h-9 rounded-sm">
            <Link href={`/dashboard/projects/${needsAttention[0].id}`}>
              View Repair
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </section>
      ) : null}

      <section aria-label="Recent activity">
        <div className="flex items-end justify-between border-b border-border pb-4">
          <h3 className="text-lg font-semibold tracking-tight text-fg">
            Recent activity
          </h3>
          <Link
            href="/dashboard/projects"
            className="label-mono text-muted-foreground transition-colors hover:text-accent-signal"
          >
            All projects
          </Link>
        </div>

        {activity.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">
            No activity yet. Send your first repair request to get started.
          </p>
        ) : (
          <ul>
            {activity.map(({ project, entry }) => (
              <li
                key={entry.id}
                className="flex flex-col gap-2 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 bg-accent-signal"
                  />
                  <div>
                    <p className="text-sm font-medium text-fg">{entry.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {project.name} — {entry.body}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 pl-6 sm:pl-0">
                  <StatusBadge status={project.status} />
                  <span className="label-mono whitespace-nowrap text-muted-foreground/70">
                    {formatDate(entry.timestamp)} · {formatTime(entry.timestamp)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
