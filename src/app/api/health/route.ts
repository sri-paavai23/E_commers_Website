import { connection } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { getDatabaseHealth } from "@/lib/db";
import { validateServerEnv } from "@/lib/env";

export async function GET(): Promise<Response> {
  await connection();

  try {
    validateServerEnv();
    const db = await getDatabaseHealth();

    return apiSuccess({
      status: db.connected ? "healthy" : "degraded",
      database: db,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
