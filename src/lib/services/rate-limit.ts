interface Bucket {
  timestamps: number[];
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __launchRescueRateLimit?: Map<string, Bucket>;
};

function getStore(): Map<string, Bucket> {
  if (!globalForRateLimit.__launchRescueRateLimit) {
    globalForRateLimit.__launchRescueRateLimit = new Map();
  }
  return globalForRateLimit.__launchRescueRateLimit;
}

/**
 * Simple sliding-window in-memory rate limiter for auth endpoints.
 * Returns `{ allowed: true }` or `{ allowed: false, retryAfterSeconds }`.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const store = getStore();
  const now = Date.now();
  const cutoff = now - windowMs;
  const bucket = store.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000),
    );
    store.set(key, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  store.set(key, bucket);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimits(): void {
  getStore().clear();
}
