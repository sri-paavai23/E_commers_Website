import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdminMutation } from "@/lib/auth/guard";
import { revalidateCatalogCache } from "@/lib/cache-tags";
import { connectToDatabase } from "@/lib/db";
import { readSanitizedJson } from "@/lib/request-json";
import { objectIdSchema } from "@/lib/validators/common";
import { Category } from "@/models/Category";

const reorderCategoriesSchema = z.object({
  items: z
    .array(
      z.object({
        id: objectIdSchema,
        sortOrder: z.number().int().min(0).max(10000),
      })
    )
    .min(1, "At least one category must be provided"),
});

export async function PATCH(request: NextRequest): Promise<Response> {
  await connection();

  try {
    await requireAdminMutation(request);

    const body = await readSanitizedJson(request);
    const parsed = reorderCategoriesSchema.parse(body);
    await connectToDatabase();

    await Category.bulkWrite(
      parsed.items.map((item) => ({
        updateOne: {
          filter: { _id: item.id },
          update: { $set: { sortOrder: item.sortOrder } },
        },
      }))
    );

    revalidateCatalogCache();

    return apiSuccess({ updated: parsed.items.length });
  } catch (error) {
    return handleApiError(error);
  }
}
