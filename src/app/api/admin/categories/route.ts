import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdminMutation, requireAdminSession } from "@/lib/auth/guard";
import { revalidateCatalogCache } from "@/lib/cache-tags";
import { connectToDatabase } from "@/lib/db";
import { readSanitizedJson } from "@/lib/request-json";
import { sanitizePlainText } from "@/lib/sanitize";
import { generateUniqueSlug } from "@/lib/slug-helper";
import { safeImageUrlSchema, slugSchema } from "@/lib/validators/common";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { serializeCategory } from "@/models/serializers";

const adminCreateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(80, "Category name must be at most 80 characters"),
  slug: slugSchema.optional(),
  description: z
    .string()
    .trim()
    .max(300, "Description must be at most 300 characters")
    .optional()
    .default(""),
  imageUrl: safeImageUrlSchema.optional().default(""),
  imagePublicId: z.string().trim().max(250).optional().default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

export async function GET(): Promise<Response> {
  await connection();

  try {
    await requireAdminSession();
    await connectToDatabase();

    const categories = await Category.find({}).sort({ sortOrder: 1, name: 1 }).exec();

    const counts = await Product.aggregate<{ _id: string; count: number }>([
      { $group: { _id: { $toString: "$category" }, count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    const items = categories.map((doc) => {
      const dto = serializeCategory(doc);
      return {
        ...dto,
        productCount: countMap.get(dto.id) ?? 0,
      };
    });

    return apiSuccess({ categories: items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  await connection();

  try {
    await requireAdminMutation(request);

    const body = await readSanitizedJson(request);
    const parsed = adminCreateCategorySchema.parse(body);
    await connectToDatabase();

    const cleanName = sanitizePlainText(parsed.name);
    const cleanDescription = sanitizePlainText(parsed.description);
    const uniqueSlug = await generateUniqueSlug(Category, parsed.slug ?? cleanName);

    let nextSortOrder = parsed.sortOrder;
    if (nextSortOrder === undefined) {
      const last = await Category.findOne({})
        .sort({ sortOrder: -1 })
        .select("sortOrder")
        .lean();
      nextSortOrder = (last?.sortOrder ?? 0) + 1;
    }

    const created = await Category.create({
      name: cleanName,
      slug: uniqueSlug,
      description: cleanDescription,
      imageUrl: parsed.imageUrl,
      imagePublicId: parsed.imagePublicId,
      isActive: parsed.isActive,
      sortOrder: nextSortOrder,
    });

    revalidateCatalogCache(created.slug);

    return apiSuccess(
      {
        category: {
          ...serializeCategory(created),
          productCount: 0,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
