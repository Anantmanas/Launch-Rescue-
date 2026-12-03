"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Github,
  MessageSquare,
  PackageOpen,
  Paperclip,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import {
  approveRepairAction,
  postProjectCommentAction,
  provideCodeAccessAction,
  requestChangesAction,
} from "@/app/actions/project-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BuilderTag, StatusBadge } from "@/components/dashboard/status-badge";
import { useProjects } from "@/components/providers/projects-provider";
import type { Project } from "@/lib/types";
import { safeExternalHref } from "@/lib/url";
import { cn } from "@/lib/utils";

const TIMELINE_TONE: Record<string, string> = {
  submitted: "bg-fg/40",
  diagnosis: "bg-accent-olive",
  access: "bg-accent-signal",
  repair: "bg-accent-signal",
  update: "bg-accent-olive",
  approval: "bg-accent-signal",
  complete: "bg-accent-olive",
};

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function AccessIcon({ project }: { project: Project }) {
  if (project.accessMethod === "GitHub") {
    return <Github className="size-4" aria-hidden="true" />;
  }
  if (project.accessMethod === "ZIP") {
    return <PackageOpen className="size-4" aria-hidden="true" />;
  }
  return <Globe className="size-4" aria-hidden="true" />;
}

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { projects, hydrated, upsertProject } = useProjects();

  const project = projects.find((item) => item.id === params.id);

  const [accessType, setAccessType] = React.useState<"GitHub" | "ZIP">("GitHub");
  const [repoInput, setRepoInput] = React.useState("");
  const [zipInput, setZipInput] = React.useState<File | null>(null);
  const [submittingAccess, setSubmittingAccess] = React.useState(false);

  const [showRevisionForm, setShowRevisionForm] = React.useState(false);
  const [revisionNote, setRevisionNote] = React.useState("");
  const [revisionFiles, setRevisionFiles] = React.useState<File[]>([]);
  const [submittingApproval, setSubmittingApproval] = React.useState(false);

  const [comment, setComment] = React.useState("");
  const [submittingComment, setSubmittingComment] = React.useState(false);

  if (!hydrated) {
    return (
      <p className="label-mono text-muted-foreground">Loading project…</p>
    );
  }

  if (!project) {
    return (
      <div className="border border-dashed border-border px-6 py-16 text-center">
        <p className="text-lg font-semibold text-fg">Project not found</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          This repair request does not exist or was removed.
        </p>
        <Button asChild className="mt-5 h-10 rounded-sm">
          <Link href="/dashboard/projects">Back to projects</Link>
        </Button>
      </div>
    );
  }

  const showApproval = project.status === "awaiting_approval";
  const showCodeAccessPanel =
    project.status === "awaiting_code_access" ||
    (project.accessMethod === "URL" && project.status !== "completed");

  async function submitCodeAccess(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project) return;
    setSubmittingAccess(true);
    try {
      const formData = new FormData();
      formData.set("accessMethod", accessType);
      if (accessType === "GitHub") {
        formData.set("repoUrl", repoInput);
      } else if (zipInput) {
        formData.set("zipFile", zipInput);
      }

      const result = await provideCodeAccessAction(project.id, formData);
      if (result.error || !result.project) {
        toast.error(result.error ?? "Could not submit code access.");
        return;
      }
      upsertProject(result.project);
      setRepoInput("");
      setZipInput(null);
      toast.success("Code access saved. Your engineer can start the repair.");
    } finally {
      setSubmittingAccess(false);
    }
  }

  async function approve() {
    if (!project) return;
    setSubmittingApproval(true);
    try {
      const result = await approveRepairAction(project.id);
      if (result.error || !result.project) {
        toast.error(result.error ?? "Could not approve repair.");
        return;
      }
      upsertProject(result.project);
      toast.success("Fix approved and deployed.");
    } finally {
      setSubmittingApproval(false);
    }
  }

  async function submitRevision(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project) return;
    setSubmittingApproval(true);
    try {
      const formData = new FormData();
      formData.set("note", revisionNote);
      for (const file of revisionFiles) {
        formData.append("attachments", file);
      }
      const result = await requestChangesAction(project.id, formData);
      if (result.error || !result.project) {
        toast.error(result.error ?? "Could not submit revision request.");
        return;
      }
      upsertProject(result.project);
      setRevisionNote("");
      setRevisionFiles([]);
      setShowRevisionForm(false);
      toast("Changes requested. Your engineer is on it.");
    } finally {
      setSubmittingApproval(false);
    }
  }

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project) return;
    if (comment.trim().length < 2) {
      toast.error("Write a short message first.");
      return;
    }
    setSubmittingComment(true);
    try {
      const result = await postProjectCommentAction(project.id, comment);
      if (result.error || !result.project) {
        toast.error(result.error ?? "Could not post note.");
        return;
      }
      upsertProject(result.project);
      setComment("");
      toast.success("Note added to timeline.");
    } finally {
      setSubmittingComment(false);
    }
  }

  const hasStructuredAttachments =
    Boolean(project.attachmentItems && project.attachmentItems.length > 0);

  return (
    <div className="space-y-10">
      <Link
        href="/dashboard/projects"
        className="label-mono inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-accent-signal"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        All projects
      </Link>

      <header className="border-b border-border pb-7">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={project.status} />
          <BuilderTag builder={project.builder} />
          <span className="label-mono text-muted-foreground/70">
            {project.hosting}
          </span>
        </div>
        <h2 className="mt-4 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
          {project.name}
        </h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="label-mono text-muted-foreground">Submitted</dt>
            <dd className="mt-1.5 text-sm text-fg">
              {formatDateTime(project.submittedAt)}
            </dd>
          </div>
          <div>
            <dt className="label-mono text-muted-foreground">Live URL</dt>
            <dd className="mt-1.5 truncate text-sm text-fg">
              <a
                href={safeExternalHref(project.url)}
                target="_blank"
                rel="noreferrer noopener"
                className="hover:text-accent-signal hover:underline"
              >
                {project.url}
              </a>
            </dd>
          </div>
          <div>
            <dt className="label-mono text-muted-foreground">Code access</dt>
            <dd className="mt-1.5 flex items-center gap-2 text-sm text-fg">
              <AccessIcon project={project} />
              <span>{project.accessMethod}</span>
              {project.repoUrl ? (
                <a
                  href={safeExternalHref(project.repoUrl)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="truncate text-muted-foreground hover:text-accent-signal hover:underline"
                >
                  /{project.repoUrl.split("/").pop()}
                </a>
              ) : null}
              {project.zipName ? (
                project.zipFileId ? (
                  <a
                    href={`/api/files/${project.zipFileId}`}
                    className="inline-flex items-center gap-1 truncate text-muted-foreground hover:text-accent-signal hover:underline"
                  >
                    {project.zipName}
                    <Download className="size-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="truncate text-muted-foreground">
                    {project.zipName}
                  </span>
                )
              ) : null}
            </dd>
          </div>
          <div>
            <dt className="label-mono text-muted-foreground">Priority</dt>
            <dd className="mt-1.5 text-sm capitalize text-fg">
              {project.priority}
            </dd>
          </div>
        </dl>
      </header>

      {showCodeAccessPanel ? (
        <section
          aria-label="Provide code access"
          className="border border-accent-signal/40 bg-accent-signal/8 px-6 py-6"
        >
          <p className="label-mono text-accent-signal">
            {project.status === "awaiting_code_access"
              ? "Action needed"
              : "Optional upgrade"}
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-tight text-fg">
            {project.status === "awaiting_code_access"
              ? "Share code access so we can start the fix"
              : "Ready to let us fix the code?"}
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Paste a GitHub repository link with edit permission or upload your
            exported project ZIP file.
          </p>

          <form onSubmit={submitCodeAccess} className="mt-5 space-y-4">
            <div className="flex gap-2">
              {(["GitHub", "ZIP"] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setAccessType(method)}
                  className={cn(
                    "label-mono rounded-sm border px-3 py-2 transition-colors",
                    accessType === method
                      ? "border-accent-signal bg-panel text-panel-fg"
                      : "border-border bg-surface text-fg hover:border-line-strong/40",
                  )}
                >
                  {method === "GitHub" ? "GitHub Repo" : "ZIP Upload"}
                </button>
              ))}
            </div>

            {accessType === "GitHub" ? (
              <div className="max-w-lg space-y-2">
                <Label htmlFor="provide-repo">Repository link</Label>
                <Input
                  id="provide-repo"
                  type="url"
                  placeholder="https://github.com/yourname/yourproject"
                  value={repoInput}
                  onChange={(event) => setRepoInput(event.target.value)}
                />
              </div>
            ) : (
              <div className="max-w-lg space-y-2">
                <Label htmlFor="provide-zip">Project ZIP archive</Label>
                <input
                  id="provide-zip"
                  type="file"
                  accept=".zip,application/zip"
                  onChange={(event) =>
                    setZipInput(event.target.files?.[0] ?? null)
                  }
                  className="block w-full cursor-pointer rounded-sm border border-input bg-surface text-sm file:mr-4 file:cursor-pointer file:border-0 file:bg-panel file:px-4 file:py-2.5 file:text-panel-fg"
                />
              </div>
            )}

            <Button
              type="submit"
              disabled={submittingAccess}
              className="h-10 rounded-sm px-5"
            >
              {submittingAccess ? "Saving…" : "Submit Code Access"}
            </Button>
          </form>
        </section>
      ) : null}

      {showApproval ? (
        <section
          aria-label="Approval required"
          className="border border-panel bg-panel px-6 py-6 text-panel-fg"
        >
          <p className="label-mono text-accent-signal">Your approval needed</p>
          <h3 className="mt-3 text-xl font-semibold tracking-tight">
            The fix is ready to publish
          </h3>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-panel-fg/80">
            {project.changesSummary ??
              "Your engineer has prepared the repair and staged it for review."}
          </p>

          {project.previewUrl ? (
            <div className="mt-4">
              <a
                href={safeExternalHref(project.previewUrl)}
                target="_blank"
                rel="noreferrer noopener"
                className="label-mono inline-flex items-center gap-2 text-accent-signal hover:underline"
              >
                Open staging preview
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button
              onClick={approve}
              disabled={submittingApproval}
              className="h-11 rounded-sm bg-accent-signal px-5 text-accent-ink hover:bg-accent-signal/90"
            >
              <Check className="size-4" aria-hidden="true" />
              Approve &amp; Deploy
            </Button>
            <Button
              onClick={() => setShowRevisionForm((open) => !open)}
              disabled={submittingApproval}
              variant="outline"
              className="h-11 rounded-sm border-panel-fg/30 bg-transparent px-5 text-panel-fg hover:bg-panel-fg/10 hover:text-panel-fg"
            >
              Request Changes
            </Button>
          </div>

          {showRevisionForm ? (
            <form
              onSubmit={submitRevision}
              className="mt-6 space-y-4 border-t border-panel-fg/15 pt-5"
            >
              <div className="space-y-2">
                <Label htmlFor="revision-note" className="text-panel-fg">
                  What still needs adjusting?
                </Label>
                <Textarea
                  id="revision-note"
                  rows={3}
                  value={revisionNote}
                  onChange={(event) => setRevisionNote(event.target.value)}
                  placeholder="Describe what looks off on the staging preview."
                  className="border-panel-fg/25 bg-panel-fg/5 text-panel-fg placeholder:text-panel-fg/40"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="revision-files" className="text-panel-fg">
                  Screenshots (optional)
                </Label>
                <input
                  id="revision-files"
                  type="file"
                  multiple
                  accept="image/*,.pdf"
                  onChange={(event) =>
                    setRevisionFiles(Array.from(event.target.files ?? []))
                  }
                  className="block w-full text-sm text-panel-fg/80 file:mr-4 file:border-0 file:bg-panel-fg/15 file:px-3 file:py-2 file:text-panel-fg"
                />
              </div>
              <div className="flex gap-3">
                <Button
                  type="submit"
                  disabled={submittingApproval}
                  className="h-10 rounded-sm bg-accent-signal px-5 text-accent-ink"
                >
                  {submittingApproval ? "Sending…" : "Send Revision Notes"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowRevisionForm(false)}
                  className="h-10 text-panel-fg/70 hover:text-panel-fg"
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : null}
        </section>
      ) : null}

      {project.diagnosisReport ? (
        <section
          aria-label="Diagnosis report"
          className="border border-border bg-surface-sunken/30 px-6 py-6"
        >
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-accent-olive" aria-hidden="true" />
            <p className="label-mono text-accent-olive">Diagnosis report</p>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-fg/90">
            {project.diagnosisReport}
          </p>
        </section>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Issue details">
          <h3 className="border-b border-border pb-3 text-lg font-semibold tracking-tight text-fg">
            The issue
          </h3>
          <p className="mt-4 text-sm leading-relaxed text-fg/85">
            {project.issueDescription}
          </p>

          {(hasStructuredAttachments || project.attachments.length > 0) ? (
            <div className="mt-6">
              <p className="label-mono text-muted-foreground">Attachments</p>
              <ul className="mt-3 space-y-2">
                {hasStructuredAttachments
                  ? project.attachmentItems!.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 border-b border-border py-2 text-sm text-fg/85"
                      >
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="flex items-center gap-2 hover:text-accent-signal hover:underline"
                        >
                          <Paperclip
                            className="size-4 text-accent-olive"
                            aria-hidden="true"
                          />
                          {item.fileName}
                        </a>
                        <a
                          href={item.url}
                          download={item.fileName}
                          className="label-mono text-muted-foreground hover:text-fg"
                        >
                          Download
                        </a>
                      </li>
                    ))
                  : project.attachments.map((file, idx) => (
                      <li
                        key={`${file}-${idx}`}
                        className="flex items-center justify-between gap-2 border-b border-border py-2 text-sm text-fg/85"
                      >
                        <span className="flex items-center gap-2">
                          <Paperclip
                            className="size-4 text-accent-olive"
                            aria-hidden="true"
                          />
                          {file}
                        </span>
                        <span className="label-mono text-muted-foreground/60">
                          Sample
                        </span>
                      </li>
                    ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-6">
            <p className="label-mono text-muted-foreground">Problem types</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {project.issueTypes.map((type) => (
                <span
                  key={type}
                  className="label-mono rounded-sm border border-border px-2 py-1 text-[0.6875rem] text-fg/75"
                >
                  {type}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section aria-label="Repair timeline">
          <h3 className="border-b border-border pb-3 text-lg font-semibold tracking-tight text-fg">
            Timeline
          </h3>
          <ol className="mt-4 space-y-0">
            {project.timeline.map((entry, index) => (
              <li key={entry.id} className="flex gap-4 pb-6 last:pb-0">
                <div className="flex flex-col items-center">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-2.5 shrink-0 ${TIMELINE_TONE[entry.kind] ?? "bg-fg/40"}`}
                  />
                  {index < project.timeline.length - 1 ? (
                    <span
                      className="mt-1 w-px flex-1 bg-border"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-fg">
                      {entry.title}
                    </p>
                    <p className="label-mono text-muted-foreground/70">
                      {formatDateTime(entry.timestamp)}
                    </p>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {entry.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <form
            onSubmit={submitComment}
            className="mt-6 space-y-3 border-t border-border pt-5"
          >
            <Label htmlFor="project-note" className="flex items-center gap-2">
              <MessageSquare className="size-3.5 text-accent-olive" aria-hidden="true" />
              Post a note to your engineer
            </Label>
            <Textarea
              id="project-note"
              rows={3}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Add extra context, login details, or a follow-up question."
            />
            <Button
              type="submit"
              size="sm"
              disabled={submittingComment}
              className="h-9 rounded-sm px-4"
            >
              <Send className="size-3.5" aria-hidden="true" />
              {submittingComment ? "Posting…" : "Post Note"}
            </Button>
          </form>
        </section>
      </div>

      <div className="flex justify-end border-t border-border pt-6">
        <Button
          variant="ghost"
          className="text-muted-foreground"
          onClick={() => router.push("/dashboard/projects")}
        >
          Back to projects
        </Button>
      </div>
    </div>
  );
}
