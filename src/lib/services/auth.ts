import { randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/client";
import { passwordResetTokens, users } from "@/lib/db/schema";
import {
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "@/lib/services/password";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/services/session";
import type {
  NotificationPreferences,
  PlanTier,
  User,
  UserRole,
} from "@/lib/types";

export { SESSION_COOKIE, verifySessionToken } from "@/lib/services/session";

export interface AuthResult {
  user?: User;
  error?: string;
}

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  statusUpdate: true,
  approvalNeeded: true,
  repairComplete: true,
};

function parseNotifications(json: string): NotificationPreferences {
  try {
    const parsed = JSON.parse(json) as Partial<NotificationPreferences>;
    return {
      statusUpdate: parsed.statusUpdate ?? true,
      approvalNeeded: parsed.approvalNeeded ?? true,
      repairComplete: parsed.repairComplete ?? true,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATIONS };
  }
}

export function normalizePlan(plan: string | null | undefined): PlanTier {
  if (plan === "guided_repair" || plan === "retainer" || plan === "diagnosis") {
    return plan;
  }
  return "diagnosis";
}

function normalizeRole(role: string | null | undefined): UserRole {
  return role === "admin" ? "admin" : "founder";
}

export function mapUserRow(row: typeof users.$inferSelect): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    company: row.company,
    role: normalizeRole(row.role),
    plan: normalizePlan(row.plan),
    avatarUrl: row.avatarFileId ? `/api/files/${row.avatarFileId}` : undefined,
    notifications: parseNotifications(row.notificationsJson),
  };
}

export async function getUserById(id: string): Promise<User | null> {
  const db = await getDb();
  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ? mapUserRow(rows[0]) : null;
}

export async function verifyCredentials(
  email: string,
  password: string,
): Promise<AuthResult> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return { error: "Enter your email address." };
  }
  if (!password || password.length > 128) {
    return { error: "Enter a valid password." };
  }

  const db = await getDb();
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  const row = rows[0];
  if (!row || !verifyPassword(password, row.passwordHash)) {
    return { error: "Those details do not match our records." };
  }

  return { user: mapUserRow(row) };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  plan?: string | null;
}): Promise<AuthResult> {
  if (input.password.length < 8 || input.password.length > 128) {
    return { error: "Password must be between 8 and 128 characters." };
  }
  const normalizedEmail = input.email.trim().toLowerCase();
  const db = await getDb();

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existing.length > 0) {
    return { error: "An account with that email already exists. Try logging in." };
  }

  const id = `usr_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const company = input.name.trim().split(/\s+/)[0] || input.name.trim();
  const plan = normalizePlan(input.plan);
  const now = new Date().toISOString();

  await db.insert(users).values({
    id,
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(input.password),
    company,
    role: "founder",
    plan,
    notificationsJson: JSON.stringify(DEFAULT_NOTIFICATIONS),
    createdAt: now,
  });

  const user = await getUserById(id);
  if (!user) {
    return { error: "Could not create your account. Please try again." };
  }
  return { user };
}

export async function createSession(user: Pick<User, "id" | "role">): Promise<void> {
  const store = await cookies();
  const payload: SessionPayload = {
    id: user.id,
    role: user.role,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const token = await signSessionToken(payload);
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<User | null> {
  const store = await cookies();
  const payload = await verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  return getUserById(payload.id);
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const result = await verifyCredentials(email, password);
  if (result.user) {
    await createSession(result.user);
  }
  return result;
}

export async function logout(): Promise<void> {
  await destroySession();
}

export async function createPasswordResetToken(
  email: string,
): Promise<{ user: User; rawToken: string } | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const db = await getDb();
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  await db.insert(passwordResetTokens).values({
    id: `prt_${randomUUID().replace(/-/g, "").slice(0, 12)}`,
    userId: row.id,
    tokenHash,
    expiresAt,
    usedAt: null,
  });

  return { user: mapUserRow(row), rawToken };
}

export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string,
): Promise<{ ok: boolean; error?: string }> {
  const tokenHash = sha256Hex(rawToken.trim());
  const db = await getDb();
  const rows = await db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.tokenHash, tokenHash))
    .limit(1);

  const record = rows[0];
  if (!record || record.usedAt) {
    return { ok: false, error: "This reset link is invalid or has already been used." };
  }
  if (new Date(record.expiresAt).getTime() <= Date.now()) {
    return { ok: false, error: "This reset link has expired. Request a new one." };
  }

  const now = new Date().toISOString();
  await db
    .update(users)
    .set({ passwordHash: hashPassword(newPassword) })
    .where(eq(users.id, record.userId));

  await db
    .update(passwordResetTokens)
    .set({ usedAt: now })
    .where(eq(passwordResetTokens.id, record.id));

  return { ok: true };
}
