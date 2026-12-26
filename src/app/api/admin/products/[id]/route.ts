import { connection, type NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdminMutation } from "@/lib/auth/guard";
import { revalidateCatalogCache } from "@/lib/cache-tags";
import { deleteCloudinaryImages } from "@/lib/cloudinary";
import { connectToDatabase } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { readSanitizedJson } from "@/lib/request-json";
import { sanitizePlainText } from "@/lib/sanitize";
import { generateUniqueSlug } from "@/lib/slug-helper";
import { objectIdSchema } from "@/lib/validators/common";
import { updateProductSchema } from "@/lib/validators/product";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { serializeProduct } from "@/models/serializers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
): Promise<Response> {
  await connection();

  try {
    await requireAdminMutation(request);
    const { id } = await context.params;
    const productId = objectIdSchema.parse(id);

    const body = await readSanitizedJson(request);
    const parsed = updateProductSchema.parse(body);
    await connectToDatabase();

    const existing = await Product.findById(productId).exec();
    if (!existing) {
      throw new NotFoundError("Product not found");
    }

    const nextPrice = parsed.price ?? existing.price;
    const nextOfferPrice =
      parsed.offerPrice !== undefined ? parsed.offerPrice : existing.offerPrice;

    if (
      nextOfferPrice !== null &&
      nextOfferPrice !== undefined &&
      nextOfferPrice >= nextPrice
    ) {
      throw new ValidationError("Offer price must be less than regular price", {
        offerPrice: ["Offer price must be less than regular price"],
      });
    }

    const previousCategory = await Category.findById(existing.category)
      .select("slug name")
      .lean();
    let nextCategory = previousCategory;

    if (parsed.category && parsed.category !== existing.category.toString()) {
      const foundCat = await Category.findById(parsed.category)
        .select("slug name")
        .lean();
      if (!foundCat) {
        throw new NotFoundError("Selected category does not exist");
      }
      nextCategory = foundCat;
    }

    const previousSlug = existing.slug;
    const updateFields: Record<string, unknown> = {};
    if (parsed.name !== undefined) {
      updateFields.name = sanitizePlainText(parsed.name);
    }
    if (parsed.description !== undefined) {
      updateFields.description = sanitizePlainText(parsed.description);
    }
    if (parsed.price !== undefined) {
      updateFields.price = parsed.price;
    }
    if (parsed.offerPrice !== undefined) {
      updateFields.offerPrice = parsed.offerPrice;
    }
    if (parsed.images !== undefined) {
      updateFields.images = parsed.images;
    }
    if (parsed.inStock !== undefined) {
      updateFields.inStock = parsed.inStock;
    }
    if (parsed.isActive !== undefined) {
      updateFields.isActive = parsed.isActive;
    }
    if (parsed.category !== undefined) {
      updateFields.category = parsed.category;
    }

    if (parsed.slug !== undefined) {
      updateFields.slug = await generateUniqueSlug(Product, parsed.slug, productId);
    }

    const updated = await Product.findByIdAndUpdate(
      productId,
      { $set: updateFields },
      { new: true }
    ).exec();

    if (!updated) {
      throw new NotFoundError("Product not found");
    }

    if (parsed.images !== undefined) {
      const nextPublicIds = new Set(
        parsed.images.map((img) => img.publicId).filter(Boolean)
      );
      const removedPublicIds = existing.images
        .map((img) => img.publicId)
        .filter((pid) => pid && !nextPublicIds.has(pid));

      if (removedPublicIds.length > 0) {
        await deleteCloudinaryImages(removedPublicIds);
      }
    }

    revalidateCatalogCache(previousCategory?.slug, previousSlug);
    if (
      nextCategory?.slug &&
      (nextCategory.slug !== previousCategory?.slug || updated.slug !== previousSlug)
    ) {
      revalidateCatalogCache(nextCategory.slug, updated.slug);
    }

    return apiSuccess({
      product: {
        ...serializeProduct(updated),
        categoryName: nextCategory?.name ?? "Unknown",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext
): Promise<Response> {
  await connection();

  try {
    await requireAdminMutation(request);
    const { id } = await context.params;
    const productId = objectIdSchema.parse(id);

    await connectToDatabase();

    const existing = await Product.findByIdAndDelete(productId).exec();
    if (!existing) {
      throw new NotFoundError("Product not found");
    }

    const categoryDoc = await Category.findById(existing.category)
      .select("slug")
      .lean();

    const publicIds = existing.images.map((img) => img.publicId).filter(Boolean);
    if (publicIds.length > 0) {
      await deleteCloudinaryImages(publicIds);
    }

    revalidateCatalogCache(categoryDoc?.slug, existing.slug);

    return apiSuccess({ deletedId: productId });
  } catch (error) {
    return handleApiError(error);
  }
}
