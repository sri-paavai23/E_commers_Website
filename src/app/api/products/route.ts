import { connection, type NextRequest } from "next/server";
import type { SortOrder } from "mongoose";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { escapeRegex } from "@/lib/sanitize";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { serializeProduct } from "@/models/serializers";

const productsQuerySchema = z.object({
  category: z.string().trim().optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(["newest", "price-asc", "price-desc"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

export async function GET(request: NextRequest): Promise<Response> {
  await connection();

  try {
    const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
    const query = productsQuerySchema.parse(rawParams);

    await connectToDatabase();

    let categoryFilter: Record<string, unknown> = {};
    if (query.category) {
      const cat = await Category.findOne({
        slug: query.category.toLowerCase(),
        isActive: true,
      })
        .select("_id")
        .lean();

      if (!cat) {
        throw new NotFoundError("Category not found");
      }
      categoryFilter = { category: cat._id };
    } else {
      const activeIds = await Category.find({ isActive: true }).distinct("_id").exec();
      categoryFilter = { category: { $in: activeIds } };
    }

    const filter: Record<string, unknown> = {
      ...categoryFilter,
      isActive: true,
    };

    if (query.q && query.q.length > 0) {
      filter.name = { $regex: escapeRegex(query.q), $options: "i" };
    }

    const sortMap: Record<
      "newest" | "price-asc" | "price-desc",
      Record<string, SortOrder>
    > = {
      newest: { createdAt: -1 },
      "price-asc": { price: 1, createdAt: -1 },
      "price-desc": { price: -1, createdAt: -1 },
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort(sortMap[query.sort])
        .skip(skip)
        .limit(query.limit)
        .exec(),
      Product.countDocuments(filter),
    ]);

    return apiSuccess({
      products: items.map(serializeProduct),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
