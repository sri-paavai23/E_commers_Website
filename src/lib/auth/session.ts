import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getServerEnv } from "@/lib/env";

export const ADMIN_COOKIE_NAME = "amazing_store_admin_session";
export const ADMIN_CSRF_COOKIE_NAME = "amazing_store_csrf";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

const JWT_ISSUER = "amazing-store";
const JWT_AUDIENCE = "amazing-store-admin";

export interface AdminSessionPayload {
  sub: string;
  email: string;
  role: "admin";
}

function getSecretKey(): Uint8Array {
  const { AUTH_SECRET } = getServerEnv();
  return new TextEncoder().encode(AUTH_SECRET);
}

/**
 * Verifies admin login credentials against ADMIN_EMAIL and ADMIN_PASSWORD_HASH.
 * Always executes bcrypt comparison to prevent timing-based email enumeration.
 */
export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<boolean> {
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH } = getServerEnv();
  const normalizedEmail = email.trim().toLowerCase();
  const expectedEmail = ADMIN_EMAIL.trim().toLowerCase();

  const passwordValid = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);
  return normalizedEmail === expectedEmail && passwordValid;
}

/**
 * Signs an HTTP-only JWT session token for the authenticated admin.
 */
export async function signAdminToken(email: string): Promise<string> {
  return new SignJWT({ email, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setSubject("admin")
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

/**
 * Verifies an admin JWT token and returns its typed payload, or null if invalid/expired.
 */
export async function verifyAdminToken(
  token: string
): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      payload.sub !== "admin" ||
      payload.role !== "admin" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      email: payload.email,
      role: "admin",
    };
  } catch {
    return null;
  }
}

/**
 * Reads and verifies the current admin session from HTTP-only cookies.
 */
export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifyAdminToken(token);
}
