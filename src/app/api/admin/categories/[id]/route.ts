import { connection, type NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdminMutation } from "@/lib/auth/guard";
import { revalidateCatalogCache } from "@/lib/cache-tags";
import { deleteCloudinaryImage } from "@/lib/cloudinary";
import { connectToDatabase } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { readSanitizedJson } from "@/lib/request-json";
import { sanitizePlainText } from "@/lib/sanitize";
import { generateUniqueSlug } from "@/lib/slug-helper";
import { updateCategorySchema } from "@/lib/validators/category";
import { objectIdSchema } from "@/lib/validators/common";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { serializeCategory } from "@/models/serializers";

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
    const categoryId = objectIdSchema.parse(id);

    const body = await readSanitizedJson(request);
    const parsed = updateCategorySchema.parse(body);
    await connectToDatabase();

    const existing = await Category.findById(categoryId).exec();
    if (!existing) {
      throw new NotFoundError("Category not found");
    }

    const previousSlug = existing.slug;
    const previousPublicId = existing.imagePublicId;

    const updateFields: Record<string, unknown> = {};
    if (parsed.name !== undefined) {
      updateFields.name = sanitizePlainText(parsed.name);
    }
    if (parsed.description !== undefined) {
      updateFields.description = sanitizePlainText(parsed.description);
    }
    if (parsed.imageUrl !== undefined) {
      updateFields.imageUrl = parsed.imageUrl;
    }
    if (parsed.imagePublicId !== undefined) {
      updateFields.imagePublicId = parsed.imagePublicId;
    }
    if (parsed.isActive !== undefined) {
      updateFields.isActive = parsed.isActive;
    }
    if (parsed.sortOrder !== undefined) {
      updateFields.sortOrder = parsed.sortOrder;
    }
    if (parsed.slug !== undefined) {
      updateFields.slug = await generateUniqueSlug(Category, parsed.slug, categoryId);
    }

    const updated = await Category.findByIdAndUpdate(
      categoryId,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).exec();

    if (!updated) {
      throw new NotFoundError("Category not found");
    }

    if (
      previousPublicId &&
      parsed.imagePublicId !== undefined &&
      parsed.imagePublicId !== previousPublicId
    ) {
      await deleteCloudinaryImage(previousPublicId);
    }

    revalidateCatalogCache(previousSlug);
    if (updated.slug !== previousSlug) {
      revalidateCatalogCache(updated.slug);
    }

    const productCount = await Product.countDocuments({ category: updated._id });

    return apiSuccess({
      category: {
        ...serializeCategory(updated),
        productCount,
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
    const categoryId = objectIdSchema.parse(id);

    await connectToDatabase();

    const existing = await Category.findById(categoryId).exec();
    if (!existing) {
      throw new NotFoundError("Category not found");
    }

    const productCount = await Product.countDocuments({ category: existing._id });
    const reassignToParam = request.nextUrl.searchParams.get("reassignTo");

    let targetCategorySlug: string | undefined;
    if (productCount > 0) {
      if (!reassignToParam) {
        throw new ConflictError(
          `This category contains ${productCount} product(s). Reassign them to another category before deleting.`,
          { productCount: [String(productCount)] }
        );
      }

      const targetCategoryId = objectIdSchema.parse(reassignToParam);
      if (targetCategoryId === categoryId) {
        throw new ValidationError(
          "Cannot reassign products to the category being deleted"
        );
      }

      const targetCategory = await Category.findById(targetCategoryId).exec();
      if (!targetCategory) {
        throw new NotFoundError("Target category for reassignment not found");
      }

      targetCategorySlug = targetCategory.slug;
      await Product.updateMany(
        { category: existing._id },
        { $set: { category: targetCategory._id } }
      );
    }

    await Category.findByIdAndDelete(categoryId).exec();

    if (existing.imagePublicId) {
      await deleteCloudinaryImage(existing.imagePublicId);
    }

    revalidateCatalogCache(existing.slug);
    if (targetCategorySlug) {
      revalidateCatalogCache(targetCategorySlug);
    }

    return apiSuccess({
      deletedId: categoryId,
      reassignedProducts: productCount,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
