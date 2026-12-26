import { connection } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/guard";

export async function GET(): Promise<Response> {
  await connection();

  try {
    const session = await requireAdminSession();
    return apiSuccess({
      authenticated: true,
      email: session.email,
      role: session.role,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
