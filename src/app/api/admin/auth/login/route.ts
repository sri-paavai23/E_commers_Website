import { randomUUID } from "node:crypto";
import { connection, NextResponse, type NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { verifySameOrigin } from "@/lib/auth/csrf";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_CSRF_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  signAdminToken,
  verifyAdminCredentials,
} from "@/lib/auth/session";
import { getServerEnv } from "@/lib/env";
import { RateLimitError, UnauthorizedError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { checkAdminLoginRateLimit, getClientIp } from "@/lib/rate-limit";
import { readSanitizedJson } from "@/lib/request-json";
import { adminLoginSchema } from "@/lib/validators/auth";

export async function POST(request: NextRequest): Promise<Response> {
  await connection();

  try {
    verifySameOrigin(request);

    const clientIp = getClientIp(request);
    const rateLimit = await checkAdminLoginRateLimit(clientIp);
    if (!rateLimit.allowed) {
      throw new RateLimitError(
        "Too many login attempts. Please wait and try again later."
      );
    }

    const rawBody = await readSanitizedJson(request);
    const parsed = adminLoginSchema.parse(rawBody);
    const isValid = await verifyAdminCredentials(parsed.email, parsed.password);

    if (!isValid) {
      logger.warn({ ip: clientIp }, "Failed admin login attempt");
      throw new UnauthorizedError("Invalid email or password");
    }

    const env = getServerEnv();
    const jwt = await signAdminToken(env.ADMIN_EMAIL);
    const csrfToken = randomUUID();
    const isProduction = env.NODE_ENV === "production";

    const response: NextResponse = apiSuccess({
      authenticated: true,
      email: env.ADMIN_EMAIL,
    });

    response.cookies.set(ADMIN_COOKIE_NAME, jwt, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      path: "/",
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });

    response.cookies.set(ADMIN_CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: isProduction,
      sameSite: "strict",
      path: "/",
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
