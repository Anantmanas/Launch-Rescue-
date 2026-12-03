import type { UserRole } from "@/lib/types";

export const SESSION_COOKIE = "launchrescue_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface SessionPayload {
  id: string;
  role: UserRole;
  exp: number;
}

const DEV_FALLBACK_SECRET = "launchrescue-dev-only-secret-do-not-use-in-prod";
let warnedMissingSecret = false;

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production" && !warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      "[security] SESSION_SECRET is not set; using fallback secret. Set SESSION_SECRET in production.",
    );
  }
  return DEV_FALLBACK_SECRET;
}

function toBase64Url(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64url");
  }
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    if (typeof Buffer !== "undefined") {
      return new Uint8Array(Buffer.from(input, "base64url"));
    }
    const padded =
      input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function getHmacKey(usage: "sign" | "verify"): Promise<CryptoKey> {
  const secretBytes = new TextEncoder().encode(getSessionSecret());
  return crypto.subtle.importKey(
    "raw",
    secretBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage],
  );
}

/** Signs a session payload using HMAC-SHA256 (`payloadB64Url.sigB64Url`). */
export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await getHmacKey("sign");
  const sigBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(body),
  );
  const sig = toBase64Url(new Uint8Array(sigBuffer));
  return `${body}.${sig}`;
}

/** Verifies an HMAC-SHA256 signed session token and checks expiry. */
export async function verifySessionToken(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null;
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0) return null;

  const body = token.slice(0, dotIndex);
  const sig = token.slice(dotIndex + 1);
  if (!body || !sig || sig.includes(".")) return null;

  const sigBytes = fromBase64Url(sig);
  if (!sigBytes) return null;

  try {
    const key = await getHmacKey("verify");
    const sigCopy = new Uint8Array(sigBytes.byteLength);
    sigCopy.set(sigBytes);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigCopy,
      new TextEncoder().encode(body),
    );
    if (!valid) return null;

    const jsonBytes = fromBase64Url(body);
    if (!jsonBytes) return null;
    const payload = JSON.parse(
      new TextDecoder().decode(jsonBytes),
    ) as Partial<SessionPayload>;

    if (
      !payload ||
      typeof payload.id !== "string" ||
      (payload.role !== "founder" && payload.role !== "admin") ||
      typeof payload.exp !== "number" ||
      payload.exp <= Date.now()
    ) {
      return null;
    }

    return {
      id: payload.id,
      role: payload.role,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

/** Ensures a redirect target is a safe relative path (prevents open redirects). */
export function sanitizeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  return trimmed;
}
