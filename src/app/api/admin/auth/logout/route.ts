import { connection, NextResponse, type NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { verifyAdminCsrf } from "@/lib/auth/csrf";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_CSRF_COOKIE_NAME,
  getAdminSession,
} from "@/lib/auth/session";

export async function POST(request: NextRequest): Promise<Response> {
  await connection();

  try {
    const session = await getAdminSession();
    if (session) {
      verifyAdminCsrf(request);
    }

    const isProduction = process.env.NODE_ENV === "production";
    const response: NextResponse = apiSuccess({ authenticated: false });

    response.cookies.set(ADMIN_COOKIE_NAME, "", {
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      path: "/",
      maxAge: 0,
    });

    response.cookies.set(ADMIN_CSRF_COOKIE_NAME, "", {
      httpOnly: false,
      secure: isProduction,
      sameSite: "strict",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
