import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdminMutation, requireAdminSession } from "@/lib/auth/guard";
import { revalidateCatalogCache } from "@/lib/cache-tags";
import { connectToDatabase } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { readSanitizedJson } from "@/lib/request-json";
import { escapeRegex, sanitizePlainText } from "@/lib/sanitize";
import { generateUniqueSlug } from "@/lib/slug-helper";
import {
  moneyAmountSchema,
  objectIdSchema,
  productImageSchema,
  slugSchema,
} from "@/lib/validators/common";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { serializeProduct } from "@/models/serializers";

const adminProductsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const adminCreateProductSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Product name must be at least 2 characters")
      .max(120, "Product name must be at most 120 characters"),
    slug: slugSchema.optional(),
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(2000, "Description must be at most 2000 characters"),
    price: moneyAmountSchema,
    offerPrice: moneyAmountSchema.nullable().optional().default(null),
    images: z
      .array(productImageSchema)
      .max(8, "A product can have at most 8 images")
      .default([]),
    inStock: z.boolean().optional().default(true),
    isActive: z.boolean().optional().default(true),
    category: objectIdSchema,
  })
  .refine(
    (data) =>
      data.offerPrice === null ||
      data.offerPrice === undefined ||
      data.offerPrice < data.price,
    {
      message: "Offer price must be less than regular price",
      path: ["offerPrice"],
    }
  );

export async function GET(request: NextRequest): Promise<Response> {
  await connection();

  try {
    await requireAdminSession();

    const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
    const query = adminProductsQuerySchema.parse(rawParams);

    await connectToDatabase();

    const filter: Record<string, unknown> = {};
    if (query.category && query.category !== "all") {
      filter.category = objectIdSchema.parse(query.category);
    }

    if (query.q && query.q.length > 0) {
      const escaped = escapeRegex(query.q);
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { slug: { $regex: escaped, $options: "i" } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [products, total, categories] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).exec(),
      Product.countDocuments(filter),
      Category.find({}).select("_id name").lean(),
    ]);

    const categoryNameMap = new Map(categories.map((c) => [c._id.toString(), c.name]));

    return apiSuccess({
      products: products.map((doc) => {
        const dto = serializeProduct(doc);
        return {
          ...dto,
          categoryName: categoryNameMap.get(dto.category) ?? "Unknown",
        };
      }),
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

export async function POST(request: NextRequest): Promise<Response> {
  await connection();

  try {
    await requireAdminMutation(request);

    const body = await readSanitizedJson(request);
    const parsed = adminCreateProductSchema.parse(body);
    await connectToDatabase();

    const categoryDoc = await Category.findById(parsed.category).exec();
    if (!categoryDoc) {
      throw new NotFoundError("Selected category does not exist");
    }

    const cleanName = sanitizePlainText(parsed.name);
    const cleanDescription = sanitizePlainText(parsed.description);
    const uniqueSlug = await generateUniqueSlug(Product, parsed.slug ?? cleanName);

    const created = await Product.create({
      name: cleanName,
      slug: uniqueSlug,
      description: cleanDescription,
      price: parsed.price,
      offerPrice: parsed.offerPrice,
      images: parsed.images,
      inStock: parsed.inStock,
      isActive: parsed.isActive,
      category: categoryDoc._id,
    });

    revalidateCatalogCache(categoryDoc.slug, created.slug);

    return apiSuccess(
      {
        product: {
          ...serializeProduct(created),
          categoryName: categoryDoc.name,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
