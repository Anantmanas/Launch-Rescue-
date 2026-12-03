"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Download, RotateCcw, Send, Wrench } from "lucide-react";
import { toast } from "sonner";
import { adminUpdateProjectAction } from "@/app/actions/admin-actions";
import {
  replySupportTicketAction,
  toggleTicketStatusAction,
} from "@/app/actions/support-actions";
import { PageHeader } from "@/components/dashboard/page-header";
import { BuilderTag, StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  STATUS_LABELS,
  type Project,
  type ProjectStatus,
  type SupportTicket,
  type TimelineKind,
} from "@/lib/types";
import { safeExternalHref } from "@/lib/url";
import { cn } from "@/lib/utils";

type AdminProject = Project & { ownerName?: string; ownerEmail?: string };
type AdminTicket = SupportTicket & { ownerName?: string; ownerEmail?: string };

interface AdminClientProps {
  initialProjects: AdminProject[];
  initialTickets: AdminTicket[];
}

interface ProjectDraft {
  status: ProjectStatus;
  diagnosisReport: string;
  changesSummary: string;
  previewUrl: string;
  timelineTitle: string;
  timelineBody: string;
  timelineKind: TimelineKind;
}

const TIMELINE_KINDS: TimelineKind[] = [
  "diagnosis",
  "access",
  "repair",
  "update",
  "approval",
  "complete",
];

export function AdminClient({
  initialProjects,
  initialTickets,
}: AdminClientProps) {
  const router = useRouter();
  const [projects, setProjects] = React.useState<AdminProject[]>(initialProjects);
  const [tickets, setTickets] = React.useState<AdminTicket[]>(initialTickets);
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialProjects[0]?.id ?? null,
  );
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [replyText, setReplyText] = React.useState<Record<string, string>>({});

  const [drafts, setDrafts] = React.useState<Record<string, ProjectDraft>>(() =>
    Object.fromEntries(
      initialProjects.map((p) => [
        p.id,
        {
          status: p.status,
          diagnosisReport: p.diagnosisReport ?? "",
          changesSummary: p.changesSummary ?? "",
          previewUrl: p.previewUrl ?? "",
          timelineTitle: "",
          timelineBody: "",
          timelineKind: "update",
        },
      ]),
    ),
  );

  function updateDraft(id: string, patch: Partial<ProjectDraft>) {
    setDrafts((current) => ({
      ...current,
      [id]: { ...current[id], ...patch },
    }));
  }

  async function saveProject(projectId: string) {
    const draft = drafts[projectId];
    if (!draft) return;
    setSavingId(projectId);
    try {
      const formData = new FormData();
      formData.set("projectId", projectId);
      formData.set("status", draft.status);
      formData.set("diagnosisReport", draft.diagnosisReport);
      formData.set("changesSummary", draft.changesSummary);
      formData.set("previewUrl", draft.previewUrl);
      formData.set("timelineTitle", draft.timelineTitle);
      formData.set("timelineBody", draft.timelineBody);
      formData.set("timelineKind", draft.timelineKind);

      const result = await adminUpdateProjectAction(formData);
      if (result.error || !result.project) {
        toast.error(result.error ?? "Could not update project.");
        return;
      }
      setProjects((current) =>
        current.map((p) =>
          p.id === projectId ? { ...p, ...result.project! } : p,
        ),
      );
      updateDraft(projectId, { timelineTitle: "", timelineBody: "" });
      toast.success("Project updated and founder notified.");
      router.refresh();
    } finally {
      setSavingId(null);
    }
  }

  async function sendTicketReply(ticketId: string) {
    const body = (replyText[ticketId] ?? "").trim();
    if (body.length < 2) {
      toast.error("Write a reply first.");
      return;
    }
    const result = await replySupportTicketAction(ticketId, body);
    if (result.error || !result.ticket) {
      toast.error(result.error ?? "Could not send reply.");
      return;
    }
    setTickets((current) =>
      current.map((t) => (t.id === ticketId ? { ...t, ...result.ticket! } : t)),
    );
    setReplyText((prev) => ({ ...prev, [ticketId]: "" }));
    toast.success("Reply sent.");
  }

  async function toggleTicket(ticket: AdminTicket) {
    const next = ticket.status === "Open" ? "Resolved" : "Open";
    const result = await toggleTicketStatusAction(ticket.id, next);
    if (result.error || !result.ticket) {
      toast.error(result.error ?? "Could not update ticket.");
      return;
    }
    setTickets((current) =>
      current.map((t) => (t.id === ticket.id ? { ...t, ...result.ticket! } : t)),
    );
    toast.success(`Ticket marked ${next.toLowerCase()}.`);
  }

  const activeProject = projects.find((p) => p.id === selectedId) ?? projects[0];
  const activeDraft = activeProject ? drafts[activeProject.id] : undefined;

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Engineer queue"
        title="Operations console"
        description="Triage founder repair requests, post diagnoses, stage fixes for approval, and answer support tickets."
      />

      <section aria-label="Repair queue" className="grid gap-8 lg:grid-cols-[0.95fr_1.25fr]">
        <div className="space-y-2">
          <h3 className="border-b border-border pb-3 text-lg font-semibold tracking-tight text-fg">
            Projects ({projects.length})
          </h3>
          <ul className="divide-y divide-border border-b border-border">
            {projects.map((project) => {
              const selected = activeProject?.id === project.id;
              return (
                <li key={project.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(project.id)}
                    className={cn(
                      "flex w-full flex-col gap-2 px-3 py-4 text-left transition-colors",
                      selected ? "bg-surface-sunken/50" : "hover:bg-surface-sunken/25",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-fg">{project.name}</span>
                      <StatusBadge status={project.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <BuilderTag builder={project.builder} />
                      <span>{project.ownerEmail ?? "Founder"}</span>
                      {project.priority === "urgent" ? (
                        <span className="label-mono text-accent-signal">
                          Urgent
                        </span>
                      ) : null}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {activeProject && activeDraft ? (
          <div className="border border-border bg-surface p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="label-mono text-muted-foreground">
                  {activeProject.ownerName ?? "Founder"} ·{" "}
                  {activeProject.ownerEmail ?? ""}
                </p>
                <h3 className="mt-1 text-2xl font-semibold text-fg">
                  {activeProject.name}
                </h3>
                <a
                  href={safeExternalHref(activeProject.url)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="break-all text-sm text-accent-signal hover:underline"
                >
                  {activeProject.url}
                </a>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeProject.repoUrl ? (
                  <Button asChild size="sm" variant="outline" className="rounded-sm">
                    <a
                      href={safeExternalHref(activeProject.repoUrl)}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      Open GitHub
                    </a>
                  </Button>
                ) : null}
                {activeProject.zipFileId ? (
                  <Button asChild size="sm" variant="outline" className="rounded-sm">
                    <a href={`/api/files/${activeProject.zipFileId}`}>
                      <Download className="size-3.5" aria-hidden="true" />
                      Download ZIP
                    </a>
                  </Button>
                ) : null}
              </div>
            </div>

            <p className="text-sm leading-relaxed text-fg/85">
              {activeProject.issueDescription}
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="admin-status">Project status</Label>
                <Select
                  value={activeDraft.status}
                  onValueChange={(value) =>
                    updateDraft(activeProject.id, {
                      status: value as ProjectStatus,
                    })
                  }
                >
                  <SelectTrigger id="admin-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(STATUS_LABELS) as ProjectStatus[]).map(
                      (statusKey) => (
                        <SelectItem key={statusKey} value={statusKey}>
                          {STATUS_LABELS[statusKey]}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-preview">Staging preview URL</Label>
                <Input
                  id="admin-preview"
                  placeholder="https://staging-app.example.com"
                  value={activeDraft.previewUrl}
                  onChange={(event) =>
                    updateDraft(activeProject.id, {
                      previewUrl: event.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="admin-diagnosis">Diagnosis report</Label>
              <Textarea
                id="admin-diagnosis"
                rows={3}
                placeholder="Plain-language root cause for the founder."
                value={activeDraft.diagnosisReport}
                onChange={(event) =>
                  updateDraft(activeProject.id, {
                    diagnosisReport: event.target.value,
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="admin-summary">
                Approval summary (shown when Awaiting Approval)
              </Label>
              <Textarea
                id="admin-summary"
                rows={3}
                placeholder="Summary of changes ready for founder sign-off."
                value={activeDraft.changesSummary}
                onChange={(event) =>
                  updateDraft(activeProject.id, {
                    changesSummary: event.target.value,
                  })
                }
              />
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <p className="label-mono text-muted-foreground">
                Post timeline update (optional)
              </p>
              <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
                <Input
                  placeholder="Timeline title (e.g. Diagnosis complete)"
                  value={activeDraft.timelineTitle}
                  onChange={(event) =>
                    updateDraft(activeProject.id, {
                      timelineTitle: event.target.value,
                    })
                  }
                />
                <Select
                  value={activeDraft.timelineKind}
                  onValueChange={(value) =>
                    updateDraft(activeProject.id, {
                      timelineKind: value as TimelineKind,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMELINE_KINDS.map((kind) => (
                      <SelectItem key={kind} value={kind}>
                        {kind}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Textarea
                rows={2}
                placeholder="Update details for the founder..."
                value={activeDraft.timelineBody}
                onChange={(event) =>
                  updateDraft(activeProject.id, {
                    timelineBody: event.target.value,
                  })
                }
              />
            </div>

            <Button
              type="button"
              disabled={savingId === activeProject.id}
              onClick={() => saveProject(activeProject.id)}
              className="h-10 rounded-sm px-5"
            >
              <Wrench className="size-4" aria-hidden="true" />
              {savingId === activeProject.id ? "Saving…" : "Save & Notify Founder"}
            </Button>
          </div>
        ) : null}
      </section>

      <section aria-label="Support tickets queue">
        <h3 className="border-b border-border pb-3 text-lg font-semibold tracking-tight text-fg">
          Support tickets ({tickets.length})
        </h3>
        <ul className="divide-y divide-border">
          {tickets.map((ticket) => (
            <li key={ticket.id} className="space-y-3 py-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-fg">
                    {ticket.subject}
                  </p>
                  <p className="label-mono mt-1 text-muted-foreground">
                    {ticket.id} · {ticket.ownerEmail ?? "Founder"} ·{" "}
                    {ticket.priority} priority · {ticket.status}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => toggleTicket(ticket)}
                  className="h-8 rounded-sm"
                >
                  {ticket.status === "Open" ? (
                    <>
                      <Check className="size-3.5" aria-hidden="true" />
                      Mark Resolved
                    </>
                  ) : (
                    <>
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      Reopen
                    </>
                  )}
                </Button>
              </div>

              <div className="space-y-2 border-l-2 border-border pl-4 text-sm">
                {(ticket.messages ?? []).map((msg) => (
                  <div key={msg.id}>
                    <span className="label-mono text-muted-foreground">
                      {msg.authorName} ({msg.authorRole}):
                    </span>{" "}
                    <span className="text-fg/85">{msg.body}</span>
                  </div>
                ))}
              </div>

              <div className="flex max-w-xl gap-2">
                <Input
                  value={replyText[ticket.id] ?? ""}
                  onChange={(event) =>
                    setReplyText((prev) => ({
                      ...prev,
                      [ticket.id]: event.target.value,
                    }))
                  }
                  placeholder="Reply as engineer…"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => sendTicketReply(ticket.id)}
                  className="h-9 rounded-sm px-4"
                >
                  <Send className="size-3.5" aria-hidden="true" />
                  Reply
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
