import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { verifyAdminCsrf } from "@/lib/auth/csrf";
import { getAdminSession, type AdminSessionPayload } from "@/lib/auth/session";
import { UnauthorizedError } from "@/lib/errors";

/**
 * Enforces an authenticated admin session inside API route handlers and server actions.
 * Throws UnauthorizedError (HTTP 401) if missing or invalid.
 */
export async function requireAdminSession(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new UnauthorizedError("Admin authentication required");
  }
  return session;
}

/**
 * Enforces both an authenticated admin session and CSRF protection for mutating API routes.
 */
export async function requireAdminMutation(
  request: NextRequest
): Promise<AdminSessionPayload> {
  const session = await requireAdminSession();
  verifyAdminCsrf(request);
  return session;
}

/**
 * Enforces an authenticated admin session inside Server Components/pages.
 * Redirects unauthenticated visitors to /admin/login.
 */
export async function requireAdminPageSession(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}
