import { connection, type NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { getProductBySlugWithRelated } from "@/lib/catalog";
import { NotFoundError } from "@/lib/errors";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
): Promise<Response> {
  await connection();

  try {
    const { slug } = await context.params;
    const data = await getProductBySlugWithRelated(slug);

    if (!data) {
      throw new NotFoundError("Product not found");
    }

    return apiSuccess(data);
  } catch (error) {
    return handleApiError(error);
  }
}
