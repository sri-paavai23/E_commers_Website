import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { ADMIN_CSRF_COOKIE_NAME } from "@/lib/auth/session";
import { getPublicEnv } from "@/lib/env";
import { ForbiddenError } from "@/lib/errors";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

/**
 * Verifies that mutating browser requests originate from the same host/origin.
 */
export function verifySameOrigin(request: NextRequest): void {
  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");
  const hostHeader =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  const allowedOrigins = new Set<string>();
  try {
    allowedOrigins.add(new URL(getPublicEnv().NEXT_PUBLIC_SITE_URL).origin);
  } catch {
    // Ignore malformed fallback
  }

  if (hostHeader) {
    const proto =
      request.headers.get("x-forwarded-proto") ??
      (hostHeader.startsWith("localhost") || hostHeader.startsWith("127.0.0.1")
        ? "http"
        : "https");
    allowedOrigins.add(`${proto}://${hostHeader}`);
    allowedOrigins.add(`http://${hostHeader}`);
    allowedOrigins.add(`https://${hostHeader}`);
  }

  if (originHeader) {
    let parsedOrigin: string;
    try {
      parsedOrigin = new URL(originHeader).origin;
    } catch {
      throw new ForbiddenError("Invalid request origin");
    }
    if (!allowedOrigins.has(parsedOrigin)) {
      throw new ForbiddenError("Cross-origin request rejected");
    }
    return;
  }

  if (refererHeader) {
    let parsedRefererOrigin: string;
    try {
      parsedRefererOrigin = new URL(refererHeader).origin;
    } catch {
      throw new ForbiddenError("Invalid request referer");
    }
    if (!allowedOrigins.has(parsedRefererOrigin)) {
      throw new ForbiddenError("Cross-origin request rejected");
    }
  }
}

/**
 * Verifies same-origin AND double-submit CSRF token header (`x-csrf-token`)
 * against the `amazing_store_csrf` cookie for authenticated admin mutations.
 */
export function verifyAdminCsrf(request: NextRequest): void {
  verifySameOrigin(request);

  const cookieToken = request.cookies.get(ADMIN_CSRF_COOKIE_NAME)?.value;
  const headerToken = request.headers.get("x-csrf-token");

  if (!cookieToken || !headerToken || !safeCompare(cookieToken, headerToken)) {
    throw new ForbiddenError("Invalid or missing CSRF token");
  }
}
