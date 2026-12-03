import { NextResponse } from "next/server";
import { getSession } from "@/lib/services/auth";
import {
  getAttachmentRecord,
  readAttachmentBytes,
} from "@/lib/storage/files";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const record = await getAttachmentRecord(id);
  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (record.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const bytes = await readAttachmentBytes(record.storageKey);
  if (!bytes) {
    return NextResponse.json({ error: "File missing from storage" }, { status: 404 });
  }

  const isInline = record.mimeType.startsWith("image/");
  const disposition = isInline ? "inline" : "attachment";

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": record.mimeType || "application/octet-stream",
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `${disposition}; filename="${record.fileName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
