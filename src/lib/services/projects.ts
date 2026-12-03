import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import {
  attachments,
  projects,
  timelineEntries,
  users,
} from "@/lib/db/schema";
import { notifyUser } from "@/lib/services/notifications";
import { mapUserRow } from "@/lib/services/auth";
import type {
  AccessMethod,
  AttachmentItem,
  Builder,
  CreateProjectInput,
  HostingPlatform,
  IssueType,
  PlanTier,
  Priority,
  Project,
  ProjectStatus,
  TimelineEntry,
  TimelineKind,
} from "@/lib/types";

function parseJsonArray<T>(raw: string): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

async function hydrateProjects(
  rows: (typeof projects.$inferSelect)[],
): Promise<Project[]> {
  if (rows.length === 0) return [];
  const db = await getDb();
  const projectIds = rows.map((row) => row.id);

  const [tlRows, attRows] = await Promise.all([
    db
      .select()
      .from(timelineEntries)
      .where(inArray(timelineEntries.projectId, projectIds))
      .orderBy(asc(timelineEntries.createdAt)),
    db
      .select()
      .from(attachments)
      .where(inArray(attachments.projectId, projectIds))
      .orderBy(asc(attachments.createdAt)),
  ]);

  const tlByProject = new Map<string, TimelineEntry[]>();
  for (const tl of tlRows) {
    const list = tlByProject.get(tl.projectId) ?? [];
    list.push({
      id: tl.id,
      title: tl.title,
      body: tl.body,
      timestamp: tl.createdAt,
      kind: tl.kind as TimelineKind,
      authorRole: tl.authorRole as TimelineEntry["authorRole"],
    });
    tlByProject.set(tl.projectId, list);
  }

  const attByProject = new Map<string, AttachmentItem[]>();
  for (const att of attRows) {
    if (!att.projectId || att.purpose !== "issue_attachment") continue;
    const list = attByProject.get(att.projectId) ?? [];
    list.push({
      id: att.id,
      fileName: att.fileName,
      mimeType: att.mimeType,
      sizeBytes: att.sizeBytes,
      url: `/api/files/${att.id}`,
    });
    attByProject.set(att.projectId, list);
  }

  return rows.map((row) => {
    const attachmentNames = parseJsonArray<string>(row.attachmentsJson);
    const items = attByProject.get(row.id) ?? [];
    return {
      id: row.id,
      userId: row.userId,
      name: row.name,
      builder: row.builder as Builder,
      hosting: row.hosting as HostingPlatform,
      url: row.url,
      status: row.status as ProjectStatus,
      submittedAt: row.submittedAt,
      issueDescription: row.issueDescription,
      issueTypes: parseJsonArray<IssueType>(row.issueTypesJson),
      attachments:
        items.length > 0 ? items.map((i) => i.fileName) : attachmentNames,
      attachmentItems: items,
      accessMethod: row.accessMethod as AccessMethod,
      repoUrl: row.repoUrl ?? undefined,
      zipName: row.zipName ?? undefined,
      zipFileId: row.zipFileId ?? undefined,
      plan: row.plan as PlanTier,
      priority: row.priority as Priority,
      diagnosisReport: row.diagnosisReport ?? undefined,
      changesSummary: row.changesSummary ?? undefined,
      previewUrl: row.previewUrl ?? undefined,
      timeline: tlByProject.get(row.id) ?? [],
    };
  });
}

export function deriveProjectName(url: string): string {
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.replace(/^www\./, "");
    const label = host.split(".")[0] ?? host;
    return label.charAt(0).toUpperCase() + label.slice(1);
  } catch {
    return "Untitled Project";
  }
}

export async function getProjectsForUser(userId: string): Promise<Project[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.submittedAt));
  return hydrateProjects(rows);
}

export async function getAllProjects(): Promise<
  (Project & { ownerName?: string; ownerEmail?: string })[]
> {
  const db = await getDb();
  const [rows, userRows] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.updatedAt)),
    db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users),
  ]);
  const userMap = new Map(userRows.map((u) => [u.id, u]));
  const hydrated = await hydrateProjects(rows);
  return hydrated.map((project) => {
    const owner = project.userId ? userMap.get(project.userId) : undefined;
    return {
      ...project,
      ownerName: owner?.name,
      ownerEmail: owner?.email,
    };
  });
}

export async function getProjectByIdForUser(
  id: string,
  userId: string,
  isAdmin = false,
): Promise<Project | null> {
  const db = await getDb();
  const rows = isAdmin
    ? await db.select().from(projects).where(eq(projects.id, id)).limit(1)
    : await db
        .select()
        .from(projects)
        .where(and(eq(projects.id, id), eq(projects.userId, userId)))
        .limit(1);
  if (rows.length === 0) return null;
  const hydrated = await hydrateProjects(rows);
  return hydrated[0] ?? null;
}

export async function createProjectForUser(
  userId: string,
  input: CreateProjectInput & { zipFileId?: string; attachmentNames?: string[] },
): Promise<Project> {
  const db = await getDb();
  const now = new Date().toISOString();
  const projectId = `prj_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const timelineId = `tl_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const cleanUrl = input.url.trim();
  const name = input.name.trim() || deriveProjectName(cleanUrl);
  const attachNames = input.attachmentNames ?? input.attachments;

  await db.insert(projects).values({
    id: projectId,
    userId,
    name,
    builder: input.builder,
    hosting: input.hosting,
    url: cleanUrl,
    status: "submitted",
    submittedAt: now,
    updatedAt: now,
    issueDescription: input.issueDescription.trim(),
    issueTypesJson: JSON.stringify(input.issueTypes),
    attachmentsJson: JSON.stringify(attachNames),
    accessMethod: input.accessMethod,
    repoUrl: input.repoUrl?.trim() || null,
    zipName: input.zipName?.trim() || null,
    zipFileId: input.zipFileId || null,
    plan: input.plan,
    priority: input.priority,
    diagnosisReport: null,
    changesSummary: null,
    previewUrl: null,
  });

  await db.insert(timelineEntries).values({
    id: timelineId,
    projectId,
    authorRole: "founder",
    kind: "submitted",
    title: "Request submitted",
    body: `Repair request received for ${cleanUrl}. We will review it shortly.`,
    createdAt: now,
  });

  const created = await getProjectByIdForUser(projectId, userId, true);
  if (!created) {
    throw new Error("Failed to load newly created project.");
  }
  return created;
}

export async function provideCodeAccessForProject(params: {
  projectId: string;
  userId: string;
  accessMethod: "GitHub" | "ZIP";
  repoUrl?: string;
  zipName?: string;
  zipFileId?: string;
}): Promise<Project | null> {
  const db = await getDb();
  const existing = await getProjectByIdForUser(params.projectId, params.userId);
  if (!existing) return null;

  const now = new Date().toISOString();
  await db
    .update(projects)
    .set({
      accessMethod: params.accessMethod,
      repoUrl:
        params.accessMethod === "GitHub" ? (params.repoUrl?.trim() ?? null) : existing.repoUrl ?? null,
      zipName:
        params.accessMethod === "ZIP" ? (params.zipName ?? null) : existing.zipName ?? null,
      zipFileId:
        params.accessMethod === "ZIP" ? (params.zipFileId ?? null) : existing.zipFileId ?? null,
      status: "repair_in_progress",
      updatedAt: now,
    })
    .where(and(eq(projects.id, params.projectId), eq(projects.userId, params.userId)));

  await db.insert(timelineEntries).values({
    id: `tl_${randomUUID().replace(/-/g, "").slice(0, 12)}`,
    projectId: params.projectId,
    authorRole: "founder",
    kind: "access",
    title: "Code access shared",
    body:
      params.accessMethod === "GitHub"
        ? `Founder shared GitHub repository access (${params.repoUrl}).`
        : `Founder uploaded project archive (${params.zipName}).`,
    createdAt: now,
  });

  return getProjectByIdForUser(params.projectId, params.userId);
}

export async function updateProjectStatusForFounder(params: {
  projectId: string;
  userId: string;
  status: ProjectStatus;
  timelineEntry: Omit<TimelineEntry, "id" | "timestamp">;
}): Promise<Project | null> {
  const db = await getDb();
  const existing = await getProjectByIdForUser(params.projectId, params.userId);
  if (!existing) return null;

  const now = new Date().toISOString();
  await db
    .update(projects)
    .set({ status: params.status, updatedAt: now })
    .where(and(eq(projects.id, params.projectId), eq(projects.userId, params.userId)));

  await db.insert(timelineEntries).values({
    id: `tl_${randomUUID().replace(/-/g, "").slice(0, 12)}`,
    projectId: params.projectId,
    authorRole: "founder",
    kind: params.timelineEntry.kind,
    title: params.timelineEntry.title,
    body: params.timelineEntry.body,
    createdAt: now,
  });

  if (params.status === "completed") {
    const ownerRows = await db
      .select()
      .from(users)
      .where(eq(users.id, params.userId))
      .limit(1);
    if (ownerRows[0]) {
      await notifyUser({
        user: mapUserRow(ownerRows[0]),
        event: "repairComplete",
        subject: `${existing.name} is deployed and complete`,
        body: `Your approval for ${existing.name} has been recorded and the repair is now marked complete.`,
      });
    }
  }

  return getProjectByIdForUser(params.projectId, params.userId);
}

export async function addFounderTimelineComment(params: {
  projectId: string;
  userId: string;
  message: string;
}): Promise<Project | null> {
  const db = await getDb();
  const existing = await getProjectByIdForUser(params.projectId, params.userId);
  if (!existing) return null;

  const now = new Date().toISOString();
  await db
    .update(projects)
    .set({ updatedAt: now })
    .where(eq(projects.id, params.projectId));

  await db.insert(timelineEntries).values({
    id: `tl_${randomUUID().replace(/-/g, "").slice(0, 12)}`,
    projectId: params.projectId,
    authorRole: "founder",
    kind: "update",
    title: "Founder note",
    body: params.message.trim(),
    createdAt: now,
  });

  return getProjectByIdForUser(params.projectId, params.userId);
}

export async function updateProjectByAdmin(params: {
  projectId: string;
  status: ProjectStatus;
  diagnosisReport?: string;
  changesSummary?: string;
  previewUrl?: string;
  timelineTitle: string;
  timelineBody: string;
  timelineKind: TimelineKind;
}): Promise<Project | null> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.id, params.projectId))
    .limit(1);

  const current = rows[0];
  if (!current) return null;

  const now = new Date().toISOString();
  await db
    .update(projects)
    .set({
      status: params.status,
      diagnosisReport:
        params.diagnosisReport !== undefined
          ? params.diagnosisReport.trim() || null
          : current.diagnosisReport,
      changesSummary:
        params.changesSummary !== undefined
          ? params.changesSummary.trim() || null
          : current.changesSummary,
      previewUrl:
        params.previewUrl !== undefined
          ? params.previewUrl.trim() || null
          : current.previewUrl,
      updatedAt: now,
    })
    .where(eq(projects.id, params.projectId));

  if (params.timelineTitle.trim() && params.timelineBody.trim()) {
    await db.insert(timelineEntries).values({
      id: `tl_${randomUUID().replace(/-/g, "").slice(0, 12)}`,
      projectId: params.projectId,
      authorRole: "engineer",
      kind: params.timelineKind,
      title: params.timelineTitle.trim(),
      body: params.timelineBody.trim(),
      createdAt: now,
    });
  }

  const ownerRows = await db
    .select()
    .from(users)
    .where(eq(users.id, current.userId))
    .limit(1);

  if (ownerRows[0]) {
    const owner = mapUserRow(ownerRows[0]);
    const event =
      params.status === "awaiting_approval"
        ? "approvalNeeded"
        : params.status === "completed"
          ? "repairComplete"
          : "statusUpdate";
    await notifyUser({
      user: owner,
      event,
      subject: `Update on ${current.name}: ${params.timelineTitle.trim() || params.status}`,
      body:
        params.timelineBody.trim() ||
        `Your repair request "${current.name}" moved to ${params.status}.`,
    });
  }

  return getProjectByIdForUser(params.projectId, current.userId, true);
}
