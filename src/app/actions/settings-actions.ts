"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { getSession, getUserById } from "@/lib/services/auth";
import { hashPassword, verifyPassword } from "@/lib/services/password";
import {
  deleteAttachmentById,
  saveUploadedFile,
  validateUploadFile,
} from "@/lib/storage/files";
import type { NotificationPreferences, User } from "@/lib/types";

export async function updateProfileAction(
  formData: FormData,
): Promise<{ user?: User; error?: string }> {
  const sessionUser = await getSession();
  if (!sessionUser) return { error: "Please sign in first." };

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const company = String(formData.get("company") ?? "").trim().slice(0, 100);

  if (name.length < 2 || name.length > 80) {
    return { error: "Tell us your name (2–80 characters)." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  const db = await getDb();
  if (email !== sessionUser.email) {
    const taken = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, email), ne(users.id, sessionUser.id)))
      .limit(1);
    if (taken.length > 0) {
      return { error: "Another account already uses that email address." };
    }
  }

  const existingRow = await db
    .select({ avatarFileId: users.avatarFileId })
    .from(users)
    .where(eq(users.id, sessionUser.id))
    .limit(1);
  const previousAvatarId = existingRow[0]?.avatarFileId ?? null;

  let avatarFileId: string | undefined;
  const avatarEntry = formData.get("avatar");
  if (avatarEntry instanceof File && avatarEntry.size > 0) {
    const err = validateUploadFile(avatarEntry, "avatar");
    if (err) return { error: err };
    try {
      const saved = await saveUploadedFile({
        file: avatarEntry,
        userId: sessionUser.id,
        projectId: null,
        purpose: "avatar",
      });
      avatarFileId = saved.id;
    } catch (error) {
      return {
        error:
          error instanceof Error ? error.message : "Could not save profile picture.",
      };
    }
  }

  await db
    .update(users)
    .set({
      name,
      email,
      company: company || sessionUser.company,
      ...(avatarFileId ? { avatarFileId } : {}),
    })
    .where(eq(users.id, sessionUser.id));

  if (avatarFileId && previousAvatarId && previousAvatarId !== avatarFileId) {
    await deleteAttachmentById(previousAvatarId);
  }

  const updated = await getUserById(sessionUser.id);
  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/settings");
  return { user: updated ?? undefined };
}

export async function updatePasswordAction(
  formData: FormData,
): Promise<{ ok?: boolean; error?: string }> {
  const sessionUser = await getSession();
  if (!sessionUser) return { error: "Please sign in first." };

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword || currentPassword.length > 128) {
    return { error: "Enter your current password." };
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return { error: "Use between 8 and 128 characters for the new password." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  const db = await getDb();
  const rows = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, sessionUser.id))
    .limit(1);

  if (!rows[0] || !verifyPassword(currentPassword, rows[0].passwordHash)) {
    return { error: "Current password is incorrect." };
  }

  await db
    .update(users)
    .set({ passwordHash: hashPassword(newPassword) })
    .where(eq(users.id, sessionUser.id));

  return { ok: true };
}

export async function updateNotificationsAction(
  notifications: NotificationPreferences,
): Promise<{ user?: User; error?: string }> {
  const sessionUser = await getSession();
  if (!sessionUser) return { error: "Please sign in first." };

  const sanitized: NotificationPreferences = {
    statusUpdate: Boolean(notifications?.statusUpdate),
    approvalNeeded: Boolean(notifications?.approvalNeeded),
    repairComplete: Boolean(notifications?.repairComplete),
  };

  const db = await getDb();
  await db
    .update(users)
    .set({ notificationsJson: JSON.stringify(sanitized) })
    .where(eq(users.id, sessionUser.id));

  const updated = await getUserById(sessionUser.id);
  revalidatePath("/dashboard/settings");
  return { user: updated ?? undefined };
}
