/**
 * Validates and normalizes an external HTTP(S) URL.
 * Returns null for unsafe protocols (e.g. `javascript:`, `data:`) or invalid URLs.
 */
export function normalizeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const candidate = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname.includes(".")) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Returns a safe `href` for rendering external links in JSX, falling back to `#`
 * if the stored value is not an `http:` or `https:` URL.
 */
export function safeExternalHref(raw: string | null | undefined): string {
  return normalizeHttpUrl(raw) ?? "#";
}
