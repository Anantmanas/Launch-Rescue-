import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { createHmac, randomUUID } from "node:crypto";
import { resetDbCache } from "@/lib/db/client";
import {
  registerUser,
  verifyCredentials,
  createPasswordResetToken,
  resetPasswordWithToken,
  getUserById,
} from "@/lib/services/auth";
import {
  createInvoiceForUser,
  getInvoiceByIdForUser,
  getInvoicesForUser,
  markInvoicePaidForUser,
} from "@/lib/services/billing";
import { hashPassword, verifyPassword } from "@/lib/services/password";
import {
  createProjectForUser,
  getProjectByIdForUser,
  getProjectsForUser,
  provideCodeAccessForProject,
  updateProjectByAdmin,
  updateProjectStatusForFounder,
} from "@/lib/services/projects";
import { checkRateLimit, resetRateLimits } from "@/lib/services/rate-limit";
import {
  sanitizeRedirectPath,
  signSessionToken,
  verifySessionToken,
} from "@/lib/services/session";
import {
  createTicketForUser,
  getTicketsForUser,
  replyToTicket,
  setTicketStatus,
} from "@/lib/services/support";
import {
  deleteAttachmentById,
  getAttachmentRecord,
  hasValidMagicBytes,
  readAttachmentBytes,
  saveUploadedFile,
} from "@/lib/storage/files";
import { POST as stripeWebhookPost, verifyStripeSignature } from "@/app/api/stripe/webhook/route";
import { normalizeHttpUrl, safeExternalHref } from "@/lib/url";
import { initialWizardState, validateStep } from "@/components/wizard/types";

const TEST_DB_PATH = path.resolve(
  process.cwd(),
  ".data",
  `test-${randomUUID()}.db`,
);
const TEST_UPLOAD_DIR = path.resolve(
  process.cwd(),
  ".data",
  `test-uploads-${randomUUID()}`,
);

beforeAll(() => {
  process.env.DATABASE_URL = `file:${TEST_DB_PATH}`;
  process.env.UPLOAD_DIR = TEST_UPLOAD_DIR;
  resetDbCache();
  resetRateLimits();
});

afterAll(() => {
  resetDbCache();
  resetRateLimits();
  for (const suffix of ["", "-wal", "-shm"]) {
    try {
      fs.unlinkSync(`${TEST_DB_PATH}${suffix}`);
    } catch {
      /* ignore */
    }
  }
  try {
    fs.rmSync(TEST_UPLOAD_DIR, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
});

describe("Security: session signing, URL sanitization, passwords & rate limit", () => {
  test("signs and verifies valid session token", async () => {
    const token = await signSessionToken({
      id: "usr_123",
      role: "founder",
      exp: Date.now() + 60_000,
    });
    const decoded = await verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.id).toBe("usr_123");
    expect(decoded?.role).toBe("founder");
  });

  test("rejects tampered or expired session tokens", async () => {
    const token = await signSessionToken({
      id: "usr_123",
      role: "founder",
      exp: Date.now() + 60_000,
    });
    const [body, sig] = token.split(".");
    const tamperedBody = Buffer.from(
      JSON.stringify({ id: "usr_123", role: "admin", exp: Date.now() + 60_000 }),
    ).toString("base64url");
    expect(await verifySessionToken(`${tamperedBody}.${sig}`)).toBeNull();
    expect(await verifySessionToken(`${body}.invalid`)).toBeNull();

    const expired = await signSessionToken({
      id: "usr_123",
      role: "founder",
      exp: Date.now() - 1000,
    });
    expect(await verifySessionToken(expired)).toBeNull();
  });

  test("sanitizes redirect paths and blocks unsafe URL protocols", () => {
    expect(sanitizeRedirectPath("/dashboard/billing")).toBe("/dashboard/billing");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath(undefined, "/")).toBe("/");

    expect(normalizeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeHttpUrl("data:text/html,<script>")).toBeNull();
    expect(normalizeHttpUrl("example.com")).toBe("https://example.com/");
    expect(safeExternalHref("javascript:alert(1)")).toBe("#");
    expect(safeExternalHref("https://github.com/demo/app")).toBe(
      "https://github.com/demo/app",
    );
  });

  test("hashes with random salt and verifies in constant time", () => {
    const h1 = hashPassword("correct-horse-battery");
    const h2 = hashPassword("correct-horse-battery");
    expect(h1).not.toBe(h2);
    expect(verifyPassword("correct-horse-battery", h1)).toBe(true);
    expect(verifyPassword("wrong-password", h1)).toBe(false);
  });

  test("enforces sliding-window rate limits", () => {
    expect(checkRateLimit("test:user", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("test:user", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit("test:user", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});

describe("Database-backed auth, user isolation, projects, billing & support", () => {
  test("seeds demo and admin accounts and isolates newly registered users", async () => {
    const demo = await verifyCredentials("demo@launchrescue.com", "demo1234");
    expect(demo.user?.role).toBe("founder");

    const admin = await verifyCredentials("admin@launchrescue.com", "admin1234");
    expect(admin.user?.role).toBe("admin");

    const signup = await registerUser({
      name: "Sam Founder",
      email: "sam@example.com",
      password: "password123",
      plan: "retainer",
    });
    expect(signup.user).toBeDefined();
    expect(signup.user?.plan).toBe("retainer");

    const samLogin = await verifyCredentials("sam@example.com", "password123");
    expect(samLogin.user?.id).toBe(signup.user?.id);

    const samProjects = await getProjectsForUser(signup.user!.id);
    const samInvoices = await getInvoicesForUser(signup.user!.id);
    const samTickets = await getTicketsForUser(signup.user!.id);
    expect(samProjects.length).toBe(0);
    expect(samInvoices.length).toBe(0);
    expect(samTickets.length).toBe(0);
  });

  test("password reset flow issues single-use token and updates credentials", async () => {
    const tokenRes = await createPasswordResetToken("sam@example.com");
    expect(tokenRes).not.toBeNull();
    const resetRes = await resetPasswordWithToken(
      tokenRes!.rawToken,
      "newpassword456",
    );
    expect(resetRes.ok).toBe(true);

    const oldCheck = await verifyCredentials("sam@example.com", "password123");
    expect(oldCheck.error).toBeDefined();
    const newCheck = await verifyCredentials("sam@example.com", "newpassword456");
    expect(newCheck.user?.email).toBe("sam@example.com");

    const reuse = await resetPasswordWithToken(
      tokenRes!.rawToken,
      "anotherpass789",
    );
    expect(reuse.ok).toBe(false);
  });

  test("full repair workflow including revision loop: submit -> access -> stage -> revise -> approve", async () => {
    const sam = (await verifyCredentials("sam@example.com", "newpassword456")).user!;
    const created = await createProjectForUser(sam.id, {
      name: "Sam App",
      url: "https://sam-app.example.com",
      builder: "Lovable",
      hosting: "Vercel",
      accessMethod: "URL",
      issueTypes: ["auth"],
      issueDescription: "Sign-in button throws a 500 error on callback.",
      attachments: [],
      priority: "urgent",
      plan: "guided_repair",
    });

    expect(created.status).toBe("submitted");

    // Demo user cannot access Sam's project
    const demoForbidden = await getProjectByIdForUser(created.id, "usr_demo_001");
    expect(demoForbidden).toBeNull();

    // Admin posts diagnosis and requests code access
    const awaiting = await updateProjectByAdmin({
      projectId: created.id,
      status: "awaiting_code_access",
      diagnosisReport: "OAuth redirect URI is misconfigured.",
      timelineTitle: "Diagnosis complete",
      timelineBody: "Please share repo access so we can patch the auth handler.",
      timelineKind: "diagnosis",
    });
    expect(awaiting?.status).toBe("awaiting_code_access");

    // Founder provides GitHub access -> moves to repair_in_progress
    const inProgress = await provideCodeAccessForProject({
      projectId: created.id,
      userId: sam.id,
      accessMethod: "GitHub",
      repoUrl: "https://github.com/sam/sam-app",
    });
    expect(inProgress?.status).toBe("repair_in_progress");

    // Admin stages fix -> awaiting_approval
    const staged1 = await updateProjectByAdmin({
      projectId: created.id,
      status: "awaiting_approval",
      changesSummary: "Fixed callback URL and verified login.",
      previewUrl: "https://staging.sam-app.example.com",
      timelineTitle: "Ready for approval",
      timelineBody: "Staged for review.",
      timelineKind: "approval",
    });
    expect(staged1?.status).toBe("awaiting_approval");

    // Founder requests changes -> returns to repair_in_progress
    const revised = await updateProjectStatusForFounder({
      projectId: created.id,
      userId: sam.id,
      status: "repair_in_progress",
      timelineEntry: {
        kind: "update",
        title: "Changes requested",
        body: "Mobile redirect still hits localhost.",
      },
    });
    expect(revised?.status).toBe("repair_in_progress");

    // Admin re-stages -> awaiting_approval -> Founder approves -> completed
    await updateProjectByAdmin({
      projectId: created.id,
      status: "awaiting_approval",
      changesSummary: "Updated mobile redirect env var.",
      previewUrl: "https://staging.sam-app.example.com",
      timelineTitle: "Revision ready",
      timelineBody: "Mobile callback fixed.",
      timelineKind: "approval",
    });

    const completed = await updateProjectStatusForFounder({
      projectId: created.id,
      userId: sam.id,
      status: "completed",
      timelineEntry: {
        kind: "complete",
        title: "Approved and deployed",
        body: "Published to production.",
      },
    });
    expect(completed?.status).toBe("completed");
    expect(completed?.timeline.length).toBeGreaterThanOrEqual(6);
  });

  test("support ticket threads work end-to-end", async () => {
    const sam = (await verifyCredentials("sam@example.com", "newpassword456")).user!;
    const ticket = await createTicketForUser({
      userId: sam.id,
      authorName: sam.name,
      subject: "Question about deploy",
      message: "When does DNS propagate after deploy?",
      priority: "normal",
    });
    expect(ticket.status).toBe("Open");

    const replied = await replyToTicket({
      ticketId: ticket.id,
      authorId: "usr_admin_001",
      authorName: "Alex Rivera",
      authorRole: "admin",
      body: "Usually within 5 minutes on Vercel.",
    });
    expect(replied?.messages?.length).toBe(2);

    const resolved = await setTicketStatus({
      ticketId: ticket.id,
      userId: sam.id,
      isAdmin: false,
      status: "Resolved",
    });
    expect(resolved?.status).toBe("Resolved");
  });
});

describe("File storage integration: magic bytes, save, read, path traversal & delete", () => {
  test("saves valid PNG and ZIP files, rejects spoofed payloads, and deletes cleanly", async () => {
    const sam = (await verifyCredentials("sam@example.com", "newpassword456")).user!;

    // PNG magic header
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const pngFile = new File([pngBytes], "../evil-path/screenshot.png", {
      type: "image/png",
    });
    const savedPng = await saveUploadedFile({
      file: pngFile,
      userId: sam.id,
      projectId: null,
      purpose: "issue_attachment",
    });
    expect(savedPng.fileName).toBe("screenshot.png");

    const record = await getAttachmentRecord(savedPng.id);
    expect(record).not.toBeNull();
    const readBack = await readAttachmentBytes(record!.storageKey);
    expect(readBack?.byteLength).toBe(pngBytes.byteLength);

    // Path traversal read must return null
    expect(await readAttachmentBytes("../../package.json")).toBeNull();

    // Spoofed ZIP with plain text bytes must be rejected
    const fakeZip = new File([new TextEncoder().encode("not a zip")], "fake.zip", {
      type: "application/zip",
    });
    expect(
      saveUploadedFile({
        file: fakeZip,
        userId: sam.id,
        projectId: null,
        purpose: "project_zip",
      }),
    ).rejects.toThrow();

    // Real ZIP magic bytes pass
    expect(
      hasValidMagicBytes(new Uint8Array([0x50, 0x4b, 0x03, 0x04]), "project_zip", "application/zip"),
    ).toBe(true);

    // Delete cleans up DB and disk
    await deleteAttachmentById(savedPng.id);
    expect(await getAttachmentRecord(savedPng.id)).toBeNull();
    expect(await readAttachmentBytes(record!.storageKey)).toBeNull();
  });
});

describe("Stripe billing and webhook integration", () => {
  test("verifies Stripe signature, blocks stale replay, and processes checkout.session.completed", async () => {
    const sam = (await verifyCredentials("sam@example.com", "newpassword456")).user!;
    const inv = await createInvoiceForUser({
      userId: sam.id,
      description: "Plan upgrade — Guided Repair",
      amount: 490,
      status: "Pending",
    });
    expect(inv.status).toBe("Pending");

    const webhookSecret = "whsec_test_secret_12345";
    process.env.STRIPE_WEBHOOK_SECRET = webhookSecret;

    const payload = JSON.stringify({
      type: "checkout.session.completed",
      data: {
        object: {
          payment_status: "paid",
          metadata: {
            userId: sam.id,
            invoiceId: inv.id,
            planTier: "guided_repair",
          },
        },
      },
    });

    const nowSec = Math.floor(Date.now() / 1000);
    const sig = createHmac("sha256", webhookSecret)
      .update(`${nowSec}.${payload}`, "utf8")
      .digest("hex");

    // Stale timestamp (> 300s) rejected
    expect(
      verifyStripeSignature(payload, `t=${nowSec - 600},v1=${sig}`, webhookSecret, nowSec),
    ).toBe(false);

    // Valid webhook marks invoice Paid and updates plan
    const req = new Request("http://localhost:4000/api/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": `t=${nowSec},v1=${sig}` },
      body: payload,
    });
    const res = await stripeWebhookPost(req);
    expect(res.status).toBe(200);

    const paidInv = await getInvoiceByIdForUser(inv.id, sam.id);
    expect(paidInv?.status).toBe("Paid");
    const updatedSam = await getUserById(sam.id);
    expect(updatedSam?.plan).toBe("guided_repair");

    // Direct markInvoicePaidForUser still works
    const inv2 = await createInvoiceForUser({
      userId: sam.id,
      description: "Extra Repair",
      amount: 149,
      status: "Pending",
    });
    const marked = await markInvoicePaidForUser(inv2.id, sam.id);
    expect(marked?.status).toBe("Paid");
  });
});

describe("Wizard validation", () => {
  test("validates each step correctly", () => {
    expect(Object.keys(validateStep(1, initialWizardState))).toEqual([
      "url",
      "builder",
      "hosting",
    ]);

    const step2Bad = {
      ...initialWizardState,
      accessMethod: "GitHub" as const,
      repoUrl: "https://gitlab.com/foo/bar",
    };
    expect(validateStep(2, step2Bad).repoUrl).toBeDefined();

    const step3Bad = {
      ...initialWizardState,
      issueTypes: [],
      description: "short",
    };
    expect(Object.keys(validateStep(3, step3Bad))).toEqual([
      "issueTypes",
      "description",
    ]);

    expect(validateStep(4, initialWizardState).terms).toBeDefined();
  });
});
