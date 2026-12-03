import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "@/lib/db/schema";
import { seedDatabase } from "@/lib/db/seed";

export type AppDatabase = LibSQLDatabase<typeof schema>;

interface GlobalDbState {
  client: Client | null;
  db: AppDatabase | null;
  initPromise: Promise<AppDatabase> | null;
  dbUrl: string | null;
}

const globalForDb = globalThis as typeof globalThis & {
  __launchRescueDb?: GlobalDbState;
};

function getGlobalState(): GlobalDbState {
  if (!globalForDb.__launchRescueDb) {
    globalForDb.__launchRescueDb = {
      client: null,
      db: null,
      initPromise: null,
      dbUrl: null,
    };
  }
  return globalForDb.__launchRescueDb;
}

const DDL_STATEMENTS = [
  `PRAGMA foreign_keys = ON`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    company TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'founder',
    plan TEXT NOT NULL DEFAULT 'diagnosis',
    avatar_file_id TEXT,
    notifications_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    builder TEXT NOT NULL,
    hosting TEXT NOT NULL,
    url TEXT NOT NULL,
    status TEXT NOT NULL,
    submitted_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    issue_description TEXT NOT NULL,
    issue_types_json TEXT NOT NULL,
    attachments_json TEXT NOT NULL,
    access_method TEXT NOT NULL,
    repo_url TEXT,
    zip_name TEXT,
    zip_file_id TEXT,
    plan TEXT NOT NULL,
    priority TEXT NOT NULL,
    diagnosis_report TEXT,
    changes_summary TEXT,
    preview_url TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS timeline_entries (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    author_role TEXT NOT NULL DEFAULT 'system',
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL DEFAULT 'issue_attachment',
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    storage_key TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL,
    stripe_session_id TEXT,
    created_at TEXT NOT NULL,
    paid_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS support_tickets (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    priority TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ticket_messages (
    id TEXT PRIMARY KEY NOT NULL,
    ticket_id TEXT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL,
    author_role TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    used_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_timeline_project ON timeline_entries(project_id)`,
  `CREATE INDEX IF NOT EXISTS idx_attachments_project ON attachments(project_id)`,
  `CREATE INDEX IF NOT EXISTS idx_invoices_user ON invoices(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_tickets_user ON support_tickets(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket ON ticket_messages(ticket_id)`,
];

function resolveDbUrl(): string {
  const configured = process.env.DATABASE_URL?.trim();
  if (configured) return configured;
  return "file:.data/launchrescue.db";
}

function ensureLocalDir(url: string): void {
  if (!url.startsWith("file:") || url === "file::memory:") return;
  const rawPath = url.slice("file:".length);
  if (!rawPath || rawPath === ":memory:") return;
  const dir = path.dirname(
    path.resolve(/*turbopackIgnore: true*/ process.cwd(), rawPath),
  );
  fs.mkdirSync(dir, { recursive: true });
}

export async function getDb(): Promise<AppDatabase> {
  const state = getGlobalState();
  const targetUrl = resolveDbUrl();

  if (state.initPromise && state.dbUrl === targetUrl) {
    return state.initPromise;
  }

  state.dbUrl = targetUrl;
  state.initPromise = (async () => {
    ensureLocalDir(targetUrl);
    const client = createClient({
      url: targetUrl,
      authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
    });
    if (targetUrl.startsWith("file:") && targetUrl !== "file::memory:") {
      await client.execute("PRAGMA journal_mode = WAL");
    }
    for (const stmt of DDL_STATEMENTS) {
      await client.execute(stmt);
    }
    const db = drizzle(client, { schema });
    await seedDatabase(db);
    state.client = client;
    state.db = db;
    return db;
  })();

  try {
    return await state.initPromise;
  } catch (error) {
    state.initPromise = null;
    throw error;
  }
}

/** Resets cached database connections (intended for test isolation). */
export function resetDbCache(): void {
  const state = getGlobalState();
  if (state.client) {
    try {
      state.client.close();
    } catch {
      /* ignore close errors */
    }
  }
  state.client = null;
  state.db = null;
  state.initPromise = null;
  state.dbUrl = null;
}
