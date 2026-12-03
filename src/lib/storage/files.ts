import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { attachments } from "@/lib/db/schema";
import type { AttachmentItem } from "@/lib/types";

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_ZIP_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

const IMAGE_AND_DOC_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

const AVATAR_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

const ZIP_MIME_TYPES = new Set([
  "application/zip",
  "application/x-zip-compressed",
  "application/octet-stream",
]);

export type UploadPurpose = "issue_attachment" | "project_zip" | "avatar";

function resolveStorageRoot(): string {
  const configured = process.env.UPLOAD_DIR?.trim();
  if (configured) return path.resolve(/*turbopackIgnore: true*/ configured);
  return path.join(process.cwd(), ".data", "uploads");
}

function sanitizeFilename(name: string): string {
  const base = path.basename(name || "file").replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "file";
}

function matchesPrefix(bytes: Uint8Array, signature: number[]): boolean {
  if (bytes.length < signature.length) return false;
  return signature.every((byte, idx) => bytes[idx] === byte);
}

/** Verifies file header magic bytes match the expected purpose/MIME family. */
export function hasValidMagicBytes(
  bytes: Uint8Array,
  purpose: UploadPurpose,
  mimeType: string,
): boolean {
  if (purpose === "project_zip") {
    // Standard ZIP local file header (PK\x03\x04) or empty archive (PK\x05\x06)
    return (
      matchesPrefix(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
      matchesPrefix(bytes, [0x50, 0x4b, 0x05, 0x06])
    );
  }

  const isPng = matchesPrefix(bytes, [0x89, 0x50, 0x4e, 0x47]);
  const isJpeg = matchesPrefix(bytes, [0xff, 0xd8, 0xff]);
  const isWebp =
    matchesPrefix(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes.length >= 12 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  const isGif = matchesPrefix(bytes, [0x47, 0x49, 0x46, 0x38]);
  const isPdf = matchesPrefix(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);

  if (purpose === "avatar") {
    if (mimeType === "image/png") return isPng;
    if (mimeType === "image/webp") return isWebp;
    return isJpeg || isPng || isWebp;
  }

  if (mimeType === "application/pdf") return isPdf;
  return isPng || isJpeg || isWebp || isGif || isPdf;
}

export function validateUploadFile(file: File, purpose: UploadPurpose): string | null {
  if (file.size <= 0) {
    return `${file.name || "File"} is empty.`;
  }

  if (purpose === "project_zip") {
    if (file.size > MAX_ZIP_BYTES) {
      return `${file.name} exceeds the 50 MB ZIP limit.`;
    }
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".zip") && !ZIP_MIME_TYPES.has(file.type)) {
      return `${file.name} must be a .zip archive.`;
    }
    return null;
  }

  if (purpose === "avatar") {
    if (file.size > MAX_AVATAR_BYTES) {
      return "Profile picture must be 5 MB or smaller.";
    }
    if (!AVATAR_MIME_TYPES.has(file.type)) {
      return "Profile picture must be a PNG, JPEG, or WebP image.";
    }
    return null;
  }

  if (file.size > MAX_ATTACHMENT_BYTES) {
    return `${file.name} exceeds the 10 MB limit.`;
  }
  if (!IMAGE_AND_DOC_MIME_TYPES.has(file.type)) {
    return `${file.name} must be an image (PNG, JPEG, WebP, GIF) or PDF.`;
  }
  return null;
}

export async function saveUploadedFile(params: {
  file: File;
  userId: string;
  projectId?: string | null;
  purpose: UploadPurpose;
}): Promise<AttachmentItem> {
  const validationError = validateUploadFile(params.file, params.purpose);
  if (validationError) {
    throw new Error(validationError);
  }

  const bytes = new Uint8Array(await params.file.arrayBuffer());
  if (!hasValidMagicBytes(bytes, params.purpose, params.file.type)) {
    throw new Error(
      `${params.file.name || "File"} contents do not match an allowed file format.`,
    );
  }

  const root = resolveStorageRoot();
  await fs.mkdir(root, { recursive: true });

  const id = `att_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const safeName = sanitizeFilename(params.file.name);
  const storageKey = `${id}_${safeName}`;
  const fullPath = path.join(root, storageKey);

  await fs.writeFile(fullPath, bytes);

  const mimeType =
    params.file.type ||
    (params.purpose === "project_zip" ? "application/zip" : "application/octet-stream");
  const now = new Date().toISOString();

  const db = await getDb();
  await db.insert(attachments).values({
    id,
    userId: params.userId,
    projectId: params.projectId ?? null,
    purpose: params.purpose,
    fileName: safeName,
    mimeType,
    sizeBytes: params.file.size,
    storageKey,
    createdAt: now,
  });

  return {
    id,
    fileName: safeName,
    mimeType,
    sizeBytes: params.file.size,
    url: `/api/files/${id}`,
  };
}

export async function getAttachmentRecord(id: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(attachments)
    .where(eq(attachments.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function readAttachmentBytes(storageKey: string): Promise<Buffer | null> {
  const root = resolveStorageRoot();
  const safeKey = path.basename(storageKey);
  const fullPath = path.resolve(/*turbopackIgnore: true*/ root, safeKey);
  if (!fullPath.startsWith(root)) {
    return null;
  }
  try {
    return await fs.readFile(/*turbopackIgnore: true*/ fullPath);
  } catch {
    return null;
  }
}

export async function deleteAttachmentById(id: string): Promise<void> {
  const record = await getAttachmentRecord(id);
  if (!record) return;
  const root = resolveStorageRoot();
  const safeKey = path.basename(record.storageKey);
  const fullPath = path.resolve(/*turbopackIgnore: true*/ root, safeKey);
  if (fullPath.startsWith(root)) {
    await fs.unlink(/*turbopackIgnore: true*/ fullPath).catch(() => undefined);
  }
  const db = await getDb();
  await db.delete(attachments).where(eq(attachments.id, id));
}
