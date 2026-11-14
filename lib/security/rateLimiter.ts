/**
 * In-Memory Sliding Window Rate Limiter & Abuse Protection (Task BE-12).
 *
 * Provides:
 * 1. Sliding-window rate limit checks by identifier key (IP or phone number).
 * 2. Proxy/Edge IP header extraction (x-forwarded-for, x-real-ip, cf-connecting-ip).
 * 3. Stale bucket eviction to prevent unbounded memory growth.
 * 4. Identifier masking for privacy-preserving server logging.
 */

export interface RateLimitOptions {
  windowMs?: number; // Time window in ms (default: 10 mins = 600,000 ms)
  max?: number;      // Maximum allowed requests within window (default: 5)
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  retryAfterSeconds: number;
}

interface WindowBucket {
  timestamps: number[];
}

const bucketStore = new Map<string, WindowBucket>();
const MAX_BUCKETS = 10000;

export function cleanupExpiredBuckets(now = Date.now(), maxAgeMs = 600000): void {
  for (const [key, bucket] of bucketStore.entries()) {
    bucket.timestamps = bucket.timestamps.filter((t) => now - t < maxAgeMs);
    if (bucket.timestamps.length === 0) {
      bucketStore.delete(key);
    }
  }
}

export function resetRateLimiter(): void {
  bucketStore.clear();
}

/**
 * Checks and updates rate limit counter for a given identifier key.
 */
export function checkRateLimit(
  key: string,
  options: RateLimitOptions = {},
  now = Date.now()
): RateLimitResult {
  const windowMs = options.windowMs ?? 600000; // 10 minutes
  const max = options.max ?? 5; // 5 requests

  if (bucketStore.size > MAX_BUCKETS) {
    cleanupExpiredBuckets(now, windowMs);
  }

  let bucket = bucketStore.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    bucketStore.set(key, bucket);
  }

  // Filter timestamps within the current sliding window
  const windowStart = now - windowMs;
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > windowStart);

  if (bucket.timestamps.length >= max) {
    const oldestInWindow = bucket.timestamps[0];
    const resetTime = oldestInWindow + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetTime - now) / 1000));

    return {
      allowed: false,
      remaining: 0,
      resetTime,
      retryAfterSeconds,
    };
  }

  // Record this request timestamp
  bucket.timestamps.push(now);
  const remaining = Math.max(0, max - bucket.timestamps.length);
  const resetTime = bucket.timestamps[0] + windowMs;

  return {
    allowed: true,
    remaining,
    resetTime,
    retryAfterSeconds: 0,
  };
}

/**
 * Extracts client IP from standard proxy and edge headers.
 */
export function getClientIpFromHeaders(
  headers: { get(name: string): string | null } | Record<string, string | string[] | undefined>
): string {
  const getHeader = (name: string): string | null => {
    if (typeof (headers as any)?.get === 'function') {
      return (headers as any).get(name);
    }
    const val = (headers as Record<string, any>)[name] || (headers as Record<string, any>)[name.toLowerCase()];
    if (Array.isArray(val)) return val[0] ?? null;
    return typeof val === 'string' ? val : null;
  };

  const xForwardedFor = getHeader('x-forwarded-for');
  if (xForwardedFor) {
    const firstIp = xForwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = getHeader('x-real-ip');
  if (realIp?.trim()) return realIp.trim();

  const cfIp = getHeader('cf-connecting-ip');
  if (cfIp?.trim()) return cfIp.trim();

  return '127.0.0.1';
}

/**
 * Obfuscates sensitive identifiers (IP, phone) for safe server logging.
 */
export function maskIdentifier(identifier: string): string {
  if (!identifier) return 'anonymous';

  // IPv4 masking: 192.168.1.100 -> 192.168.***.***
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(identifier)) {
    const parts = identifier.split('.');
    return `${parts[0]}.${parts[1]}.***.***`;
  }

  // 10-digit phone masking: 9876543210 -> 98******10
  if (/^\d{10}$/.test(identifier)) {
    return `${identifier.slice(0, 2)}******${identifier.slice(8)}`;
  }

  // General string masking
  if (identifier.length > 4) {
    return `${identifier.slice(0, 2)}***${identifier.slice(-2)}`;
  }

  return '***';
}
