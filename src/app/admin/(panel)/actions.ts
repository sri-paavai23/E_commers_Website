"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { slugify } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/database";

export interface ActionFeedback {
  error: string | null;
  success: string | null;
}

const STORAGE_BUCKET = "product-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

async function uploadImageIfProvided(
  folder: "categories" | "products",
  file: FormDataEntryValue | null
): Promise<{ imageUrl: string; imagePath: string } | null> {
  if (!(file instanceof File) || file.size === 0) {
    return null;
  }

  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) {
    throw new Error("Only JPG, PNG, and WebP images are allowed.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image file size must be 5 MB or smaller.");
  }

  const supabase = await createServerSupabaseClient();
  const path = `${folder}/${randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);

  return { imageUrl: publicUrl, imagePath: path };
}

async function removeStorageFile(path: string): Promise<void> {
  if (!path) {
    return;
  }
  const supabase = await createServerSupabaseClient();
  await supabase.storage.from(STORAGE_BUCKET).remove([path]);
}

function revalidateCatalogPages(): void {
  revalidatePath("/");
  revalidatePath("/category/[slug]", "page");
  revalidatePath("/product/[slug]", "page");
  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
}

export async function updateOrderStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const orderId = String(formData.get("orderId") ?? "").trim();
  const nextStatus = String(formData.get("status") ?? "").trim() as OrderStatus;

  if (!orderId || (nextStatus !== "Pending" && nextStatus !== "Completed")) {
    return;
  }

  const supabase = await createServerSupabaseClient();
  await supabase.from("orders").update({ status: nextStatus }).eq("id", orderId);

  revalidatePath("/admin");
}

export async function saveCategoryAction(
  _prevState: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const isActive = formData.get("isActive") === "on";
  const imageFile = formData.get("image");

  if (name.length < 2 || name.length > 80) {
    return { error: "Category name must be 2 to 80 characters.", success: null };
  }

  const slug = slugify(rawSlug || name);
  if (!slug) {
    return { error: "Please provide a valid category name or slug.", success: null };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const uploaded = await uploadImageIfProvided("categories", imageFile);

    if (id) {
      const { data: existing, error: fetchError } = await supabase
        .from("categories")
        .select("image_url, image_path")
        .eq("id", id)
        .maybeSingle();

      if (fetchError || !existing) {
        return { error: "Category not found.", success: null };
      }

      const { error } = await supabase
        .from("categories")
        .update({
          name,
          slug,
          description,
          is_active: isActive,
          image_url: uploaded ? uploaded.imageUrl : existing.image_url,
          image_path: uploaded ? uploaded.imagePath : existing.image_path,
        })
        .eq("id", id);

      if (error) {
        if (uploaded) {
          await removeStorageFile(uploaded.imagePath);
        }
        return { error: error.message, success: null };
      }

      if (uploaded && existing.image_path) {
        await removeStorageFile(existing.image_path);
      }

      revalidateCatalogPages();
      return { error: null, success: "Category updated." };
    }

    const { error } = await supabase.from("categories").insert({
      name,
      slug,
      description,
      is_active: isActive,
      image_url: uploaded?.imageUrl ?? "",
      image_path: uploaded?.imagePath ?? "",
    });

    if (error) {
      if (uploaded) {
        await removeStorageFile(uploaded.imagePath);
      }
      return { error: error.message, success: null };
    }

    revalidateCatalogPages();
    return { error: null, success: "Category created." };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to save category.",
      success: null,
    };
  }
}

export async function deleteCategoryAction(
  _prevState: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { error: "Missing category ID.", success: null };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("categories")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "Cannot delete a category that still has products. Delete or move its products first.",
        success: null,
      };
    }
    return { error: error.message, success: null };
  }

  if (existing?.image_path) {
    await removeStorageFile(existing.image_path);
  }

  revalidateCatalogPages();
  return { error: null, success: "Category deleted." };
}

export async function saveProductAction(
  _prevState: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(formData.get("price"));
  const inStock = formData.get("inStock") === "on";
  const isActive = formData.get("isActive") === "on";
  const imageFile = formData.get("image");

  if (!categoryId) {
    return { error: "Please select a category.", success: null };
  }
  if (name.length < 2 || name.length > 120) {
    return { error: "Product name must be 2 to 120 characters.", success: null };
  }
  if (!Number.isFinite(price) || price < 0) {
    return { error: "Price must be a valid non-negative number.", success: null };
  }

  const slug = slugify(rawSlug || name);
  if (!slug) {
    return { error: "Please provide a valid product name or slug.", success: null };
  }

  const roundedPrice = Math.round(price * 100) / 100;

  try {
    const supabase = await createServerSupabaseClient();
    const uploaded = await uploadImageIfProvided("products", imageFile);

    if (id) {
      const { data: existing, error: fetchError } = await supabase
        .from("products")
        .select("image_url, image_path")
        .eq("id", id)
        .maybeSingle();

      if (fetchError || !existing) {
        return { error: "Product not found.", success: null };
      }

      const { error } = await supabase
        .from("products")
        .update({
          category_id: categoryId,
          name,
          slug,
          description,
          price: roundedPrice,
          in_stock: inStock,
          is_active: isActive,
          image_url: uploaded ? uploaded.imageUrl : existing.image_url,
          image_path: uploaded ? uploaded.imagePath : existing.image_path,
        })
        .eq("id", id);

      if (error) {
        if (uploaded) {
          await removeStorageFile(uploaded.imagePath);
        }
        return { error: error.message, success: null };
      }

      if (uploaded && existing.image_path) {
        await removeStorageFile(existing.image_path);
      }

      revalidateCatalogPages();
      return { error: null, success: "Product updated." };
    }

    const { error } = await supabase.from("products").insert({
      category_id: categoryId,
      name,
      slug,
      description,
      price: roundedPrice,
      in_stock: inStock,
      is_active: isActive,
      image_url: uploaded?.imageUrl ?? "",
      image_path: uploaded?.imagePath ?? "",
    });

    if (error) {
      if (uploaded) {
        await removeStorageFile(uploaded.imagePath);
      }
      return { error: error.message, success: null };
    }

    revalidateCatalogPages();
    return { error: null, success: "Product created." };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to save product.",
      success: null,
    };
  }
}

export async function deleteProductAction(
  _prevState: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { error: "Missing product ID.", success: null };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("products")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    return { error: error.message, success: null };
  }

  if (existing?.image_path) {
    await removeStorageFile(existing.image_path);
  }

  revalidateCatalogPages();
  return { error: null, success: "Product deleted." };
}
