import { AppError } from "@/lib/errors";

const buckets = new Map<string, number[]>();

export function resetRateLimits() {
  buckets.clear();
}

export function assertRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const timestamps = (buckets.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs);

  if (timestamps.length >= limit) {
    throw new AppError("RATE_LIMITED", "Too many requests. Please try again shortly.", {
      retryAfter: Math.ceil(windowMs / 1000),
    });
  }

  timestamps.push(now);
  buckets.set(key, timestamps);
}
