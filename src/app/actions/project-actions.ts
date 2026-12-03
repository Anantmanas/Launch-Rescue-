"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { projects } from "@/lib/db/schema";
import { getPlanByTier } from "@/lib/plans";
import { getSession } from "@/lib/services/auth";
import { createInvoiceForUser } from "@/lib/services/billing";
import {
  addFounderTimelineComment,
  createProjectForUser,
  getProjectByIdForUser,
  provideCodeAccessForProject,
  updateProjectStatusForFounder,
} from "@/lib/services/projects";
import { saveUploadedFile, validateUploadFile } from "@/lib/storage/files";
import {
  BUILDERS,
  HOSTING_PLATFORMS,
  ISSUE_TYPES,
  type AccessMethod,
  type Builder,
  type HostingPlatform,
  type IssueType,
  type PlanTier,
  type Priority,
  type Project,
} from "@/lib/types";
import { normalizeHttpUrl } from "@/lib/url";

export interface ProjectActionResult {
  project?: Project;
  error?: string;
}

const VALID_ISSUE_TYPES = new Set<IssueType>(ISSUE_TYPES.map((t) => t.value));
const VALID_ACCESS_METHODS = new Set<AccessMethod>(["URL", "GitHub", "ZIP"]);

function parseIssueTypes(raw: FormDataEntryValue | null): IssueType[] {
  if (typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is IssueType =>
        typeof item === "string" && VALID_ISSUE_TYPES.has(item as IssueType),
    );
  } catch {
    return [];
  }
}

export async function createRepairAction(
  formData: FormData,
): Promise<ProjectActionResult> {
  const user = await getSession();
  if (!user) return { error: "Please sign in to submit a repair." };

  const name = String(formData.get("name") ?? "").trim().slice(0, 100);
  const rawUrl = String(formData.get("url") ?? "").trim();
  const safeUrl = normalizeHttpUrl(rawUrl);
  if (!safeUrl) {
    return { error: "Enter a valid website URL (http:// or https://)." };
  }

  const builderRaw = String(formData.get("builder") ?? "Other");
  const hostingRaw = String(formData.get("hosting") ?? "Unknown");
  const accessRaw = String(formData.get("accessMethod") ?? "URL");
  const accessMethod: AccessMethod = VALID_ACCESS_METHODS.has(
    accessRaw as AccessMethod,
  )
    ? (accessRaw as AccessMethod)
    : "URL";

  const rawRepoUrl = String(formData.get("repoUrl") ?? "").trim();
  const safeRepoUrl = rawRepoUrl ? normalizeHttpUrl(rawRepoUrl) : null;
  const issueDescription = String(formData.get("issueDescription") ?? "").trim();
  const issueTypes = parseIssueTypes(formData.get("issueTypes"));
  const priority: Priority =
    String(formData.get("priority") ?? "standard") === "urgent"
      ? "urgent"
      : "standard";
  const planRaw = String(formData.get("plan") ?? "diagnosis");
  const plan: PlanTier =
    planRaw === "guided_repair" || planRaw === "retainer" ? planRaw : "diagnosis";

  if (issueTypes.length === 0) return { error: "Pick at least one problem type." };
  if (issueDescription.length < 20) {
    return { error: "Describe the issue with at least 20 characters." };
  }
  if (
    accessMethod === "GitHub" &&
    (!safeRepoUrl || !/^https:\/\/github\.com\/.+/.test(safeRepoUrl))
  ) {
    return { error: "Enter a valid GitHub repository URL." };
  }

  const zipEntry = formData.get("zipFile");
  const zipFile = zipEntry instanceof File && zipEntry.size > 0 ? zipEntry : null;
  if (accessMethod === "ZIP" && !zipFile) {
    return { error: "Upload a .zip file of your project." };
  }
  if (zipFile) {
    const zipErr = validateUploadFile(zipFile, "project_zip");
    if (zipErr) return { error: zipErr };
  }

  const attachmentFiles = formData
    .getAll("attachments")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (attachmentFiles.length > 10) {
    return { error: "Upload at most 10 attachments per request." };
  }
  for (const file of attachmentFiles) {
    const fileErr = validateUploadFile(file, "issue_attachment");
    if (fileErr) return { error: fileErr };
  }

  const builder: Builder = BUILDERS.includes(builderRaw as Builder)
    ? (builderRaw as Builder)
    : "Other";
  const hosting: HostingPlatform = HOSTING_PLATFORMS.includes(
    hostingRaw as HostingPlatform,
  )
    ? (hostingRaw as HostingPlatform)
    : "Unknown";

  const created = await createProjectForUser(user.id, {
    name,
    url: safeUrl,
    builder,
    hosting,
    accessMethod,
    repoUrl: accessMethod === "GitHub" ? safeRepoUrl ?? undefined : undefined,
    zipName: zipFile?.name,
    issueTypes,
    issueDescription,
    attachments: attachmentFiles.map((file) => file.name),
    priority,
    plan,
  });

  if (zipFile || attachmentFiles.length > 0) {
    const db = await getDb();
    let zipFileId: string | undefined;
    const savedNames: string[] = [];

    try {
      if (zipFile) {
        const savedZip = await saveUploadedFile({
          file: zipFile,
          userId: user.id,
          projectId: created.id,
          purpose: "project_zip",
        });
        zipFileId = savedZip.id;
      }

      for (const file of attachmentFiles) {
        const savedAtt = await saveUploadedFile({
          file,
          userId: user.id,
          projectId: created.id,
          purpose: "issue_attachment",
        });
        savedNames.push(savedAtt.fileName);
      }

      await db
        .update(projects)
        .set({
          zipFileId: zipFileId ?? null,
          attachmentsJson: JSON.stringify(savedNames),
        })
        .where(eq(projects.id, created.id));
    } catch (error) {
      await db.delete(projects).where(eq(projects.id, created.id));
      return {
        error:
          error instanceof Error ? error.message : "Uploaded file was rejected.",
      };
    }
  }

  const selectedPlan = getPlanByTier(plan);
  const coveredByRetainer = user.plan === "retainer" && plan !== "retainer";
  await createInvoiceForUser({
    userId: user.id,
    projectId: created.id,
    description: coveredByRetainer
      ? `${selectedPlan.name} — ${created.name} (Included in Retainer)`
      : `${selectedPlan.name} — ${created.name}`,
    amount: coveredByRetainer ? 0 : selectedPlan.price,
    status: coveredByRetainer ? "Paid" : "Pending",
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard/billing");

  const finalProject = await getProjectByIdForUser(created.id, user.id);
  return { project: finalProject ?? created };
}

export async function provideCodeAccessAction(
  projectId: string,
  formData: FormData,
): Promise<ProjectActionResult> {
  const user = await getSession();
  if (!user) return { error: "Please sign in first." };

  const existing = await getProjectByIdForUser(projectId, user.id);
  if (!existing) return { error: "Project not found." };

  const method = String(formData.get("accessMethod") ?? "GitHub");
  if (method !== "GitHub" && method !== "ZIP") {
    return { error: "Choose GitHub or ZIP upload." };
  }

  let repoUrl: string | undefined;
  let zipName: string | undefined;
  let zipFileId: string | undefined;

  if (method === "GitHub") {
    const safeRepo = normalizeHttpUrl(String(formData.get("repoUrl") ?? ""));
    if (!safeRepo || !/^https:\/\/github\.com\/.+/.test(safeRepo)) {
      return { error: "Paste a valid GitHub repository URL (https://github.com/...)." };
    }
    repoUrl = safeRepo;
  } else {
    const entry = formData.get("zipFile");
    if (!(entry instanceof File) || entry.size === 0) {
      return { error: "Choose a .zip file to upload." };
    }
    const err = validateUploadFile(entry, "project_zip");
    if (err) return { error: err };
    try {
      const saved = await saveUploadedFile({
        file: entry,
        userId: user.id,
        projectId,
        purpose: "project_zip",
      });
      zipName = saved.fileName;
      zipFileId = saved.id;
    } catch (error) {
      return {
        error:
          error instanceof Error ? error.message : "Could not save ZIP archive.",
      };
    }
  }

  const updated = await provideCodeAccessForProject({
    projectId,
    userId: user.id,
    accessMethod: method,
    repoUrl,
    zipName,
    zipFileId,
  });

  if (!updated) return { error: "Project not found." };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${projectId}`);
  return { project: updated };
}

export async function approveRepairAction(
  projectId: string,
): Promise<ProjectActionResult> {
  const user = await getSession();
  if (!user) return { error: "Please sign in first." };

  const existing = await getProjectByIdForUser(projectId, user.id);
  if (!existing) return { error: "Project not found." };
  if (existing.status !== "awaiting_approval") {
    return { error: "This project is not awaiting approval." };
  }

  const updated = await updateProjectStatusForFounder({
    projectId,
    userId: user.id,
    status: "completed",
    timelineEntry: {
      kind: "complete",
      title: "Approved and deployed",
      body: "You approved the fix and it was published to your hosting.",
    },
  });

  if (!updated) return { error: "Could not update project." };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${projectId}`);
  return { project: updated };
}

export async function requestChangesAction(
  projectId: string,
  formData: FormData,
): Promise<ProjectActionResult> {
  const user = await getSession();
  if (!user) return { error: "Please sign in first." };

  const note = String(formData.get("note") ?? "").trim();
  if (note.length < 5) {
    return { error: "Tell your engineer what still needs to be changed." };
  }

  const existing = await getProjectByIdForUser(projectId, user.id);
  if (!existing) return { error: "Project not found." };
  if (existing.status !== "awaiting_approval") {
    return { error: "Changes can only be requested when a repair is awaiting approval." };
  }

  const files = formData
    .getAll("attachments")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (files.length > 5) {
    return { error: "Attach at most 5 screenshots per revision note." };
  }
  for (const file of files) {
    const err = validateUploadFile(file, "issue_attachment");
    if (err) return { error: err };
  }
  for (const file of files) {
    try {
      await saveUploadedFile({
        file,
        userId: user.id,
        projectId,
        purpose: "issue_attachment",
      });
    } catch (error) {
      return {
        error:
          error instanceof Error ? error.message : "Could not save attachment.",
      };
    }
  }

  const updated = await updateProjectStatusForFounder({
    projectId,
    userId: user.id,
    status: "repair_in_progress",
    timelineEntry: {
      kind: "update",
      title: "Changes requested",
      body: note,
    },
  });

  if (!updated) return { error: "Could not update project." };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${projectId}`);
  return { project: updated };
}

export async function postProjectCommentAction(
  projectId: string,
  message: string,
): Promise<ProjectActionResult> {
  const user = await getSession();
  if (!user) return { error: "Please sign in first." };
  if (typeof message !== "string" || message.trim().length < 2) {
    return { error: "Write a short message first." };
  }

  const updated = await addFounderTimelineComment({
    projectId,
    userId: user.id,
    message: message.slice(0, 2000),
  });

  if (!updated) return { error: "Project not found." };

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/projects/${projectId}`);
  return { project: updated };
}
