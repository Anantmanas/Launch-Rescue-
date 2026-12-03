"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/services/auth";
import { updateProjectByAdmin } from "@/lib/services/projects";
import type { Project, ProjectStatus, TimelineKind } from "@/lib/types";
import { normalizeHttpUrl } from "@/lib/url";

const ALLOWED_STATUSES: ProjectStatus[] = [
  "submitted",
  "awaiting_code_access",
  "repair_in_progress",
  "awaiting_approval",
  "completed",
];

const ALLOWED_KINDS: TimelineKind[] = [
  "submitted",
  "diagnosis",
  "access",
  "repair",
  "update",
  "approval",
  "complete",
];

export async function adminUpdateProjectAction(
  formData: FormData,
): Promise<{ project?: Project; error?: string }> {
  const user = await getSession();
  if (!user || user.role !== "admin") {
    return { error: "Admin access required." };
  }

  const projectId = String(formData.get("projectId") ?? "");
  const statusRaw = String(formData.get("status") ?? "repair_in_progress");
  const status = ALLOWED_STATUSES.includes(statusRaw as ProjectStatus)
    ? (statusRaw as ProjectStatus)
    : "repair_in_progress";

  const diagnosisReport = formData.has("diagnosisReport")
    ? String(formData.get("diagnosisReport") ?? "")
    : undefined;
  const changesSummary = formData.has("changesSummary")
    ? String(formData.get("changesSummary") ?? "")
    : undefined;

  let previewUrl: string | undefined;
  if (formData.has("previewUrl")) {
    const rawPreview = String(formData.get("previewUrl") ?? "").trim();
    if (rawPreview) {
      const normalized = normalizeHttpUrl(rawPreview);
      if (!normalized) {
        return { error: "Preview URL must be a valid http(s) URL." };
      }
      previewUrl = normalized;
    } else {
      previewUrl = "";
    }
  }

  const timelineTitle = String(formData.get("timelineTitle") ?? "").trim();
  const timelineBody = String(formData.get("timelineBody") ?? "").trim();
  const kindRaw = String(formData.get("timelineKind") ?? "update");
  const timelineKind = ALLOWED_KINDS.includes(kindRaw as TimelineKind)
    ? (kindRaw as TimelineKind)
    : "update";

  if (!projectId) return { error: "Project ID is required." };

  const updated = await updateProjectByAdmin({
    projectId,
    status,
    diagnosisReport,
    changesSummary,
    previewUrl,
    timelineTitle,
    timelineBody,
    timelineKind,
  });

  if (!updated) return { error: "Project not found." };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${projectId}`);
  revalidatePath("/dashboard/admin");
  return { project: updated };
}
