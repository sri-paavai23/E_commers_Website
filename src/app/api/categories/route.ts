import { connection } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { getActiveCategories } from "@/lib/catalog";

export async function GET(): Promise<Response> {
  await connection();

  try {
    const categories = await getActiveCategories();
    return apiSuccess({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}
