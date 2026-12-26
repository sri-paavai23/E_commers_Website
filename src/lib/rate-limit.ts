import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

let cachedCheckoutLimiter: Ratelimit | null = null;
let cachedLoginLimiter: Ratelimit | null = null;
let cachedUploadLimiter: Ratelimit | null = null;
const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

const CHECKOUT_WINDOW_MS = 60_000;
const CHECKOUT_MAX_REQUESTS = 8;

const LOGIN_WINDOW_MS = 15 * 60_000;
const LOGIN_MAX_REQUESTS = 5;

const UPLOAD_WINDOW_MS = 60_000;
const UPLOAD_MAX_REQUESTS = 30;

function getUpstashClient(): Redis | null {
  const env = getServerEnv();
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }
  return new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });
}

function getUpstashCheckoutLimiter(): Ratelimit | null {
  if (cachedCheckoutLimiter) {
    return cachedCheckoutLimiter;
  }
  const redis = getUpstashClient();
  if (!redis) {
    return null;
  }

  cachedCheckoutLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(CHECKOUT_MAX_REQUESTS, "60 s"),
    analytics: true,
    prefix: "amazing_store_checkout_rl",
  });

  return cachedCheckoutLimiter;
}

function getUpstashLoginLimiter(): Ratelimit | null {
  if (cachedLoginLimiter) {
    return cachedLoginLimiter;
  }
  const redis = getUpstashClient();
  if (!redis) {
    return null;
  }

  cachedLoginLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(LOGIN_MAX_REQUESTS, "15 m"),
    analytics: true,
    prefix: "amazing_store_login_rl",
  });

  return cachedLoginLimiter;
}

function getUpstashUploadLimiter(): Ratelimit | null {
  if (cachedUploadLimiter) {
    return cachedUploadLimiter;
  }
  const redis = getUpstashClient();
  if (!redis) {
    return null;
  }

  cachedUploadLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(UPLOAD_MAX_REQUESTS, "60 s"),
    analytics: true,
    prefix: "amazing_store_upload_rl",
  });

  return cachedUploadLimiter;
}

function checkMemoryRateLimit(
  key: string,
  windowMs: number,
  maxRequests: number
): RateLimitResult {
  const now = Date.now();
  const existing = memoryBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    if (memoryBuckets.size > 1000) {
      memoryBuckets.clear();
    }
    const resetAt = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetAt,
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: maxRequests - existing.count,
    resetAt: existing.resetAt,
  };
}

export function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}

/**
 * Enforces per-IP rate limiting via Upstash Redis when configured,
 * falling back to a bounded in-memory sliding bucket in local development.
 */
export async function checkOrderRateLimit(ip: string): Promise<RateLimitResult> {
  const key = `checkout:${ip}`;
  const upstash = getUpstashCheckoutLimiter();

  if (upstash) {
    try {
      const res = await upstash.limit(key);
      return {
        allowed: res.success,
        remaining: res.remaining,
        resetAt: res.reset,
      };
    } catch (error) {
      logger.warn({ err: error }, "Upstash rate limit check failed; falling back");
    }
  }

  return checkMemoryRateLimit(key, CHECKOUT_WINDOW_MS, CHECKOUT_MAX_REQUESTS);
}

/**
 * Enforces strict per-IP rate limiting on admin login attempts (5 attempts / 15 min).
 */
export async function checkAdminLoginRateLimit(ip: string): Promise<RateLimitResult> {
  const key = `admin_login:${ip}`;
  const upstash = getUpstashLoginLimiter();

  if (upstash) {
    try {
      const res = await upstash.limit(key);
      return {
        allowed: res.success,
        remaining: res.remaining,
        resetAt: res.reset,
      };
    } catch (error) {
      logger.warn(
        { err: error },
        "Upstash login rate limit check failed; falling back"
      );
    }
  }

  return checkMemoryRateLimit(key, LOGIN_WINDOW_MS, LOGIN_MAX_REQUESTS);
}

/**
 * Enforces per-IP rate limiting on signed image uploads (30 requests / min).
 */
export async function checkUploadRateLimit(ip: string): Promise<RateLimitResult> {
  const key = `admin_upload:${ip}`;
  const upstash = getUpstashUploadLimiter();

  if (upstash) {
    try {
      const res = await upstash.limit(key);
      return {
        allowed: res.success,
        remaining: res.remaining,
        resetAt: res.reset,
      };
    } catch (error) {
      logger.warn(
        { err: error },
        "Upstash upload rate limit check failed; falling back"
      );
    }
  }

  return checkMemoryRateLimit(key, UPLOAD_WINDOW_MS, UPLOAD_MAX_REQUESTS);
}
