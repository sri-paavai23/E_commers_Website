import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/types/database";

function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  );
}

export async function getActiveCategories(): Promise<Category[]> {
  if (!hasSupabaseEnv()) {
    return [];
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to load categories: ${error.message}`);
  }

  return data ?? [];
}

export async function getActiveProducts(limit = 24): Promise<Product[]> {
  if (!hasSupabaseEnv()) {
    return [];
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to load products: ${error.message}`);
  }

  return data ?? [];
}

export async function getCategoryWithProducts(slug: string): Promise<{
  category: Category;
  products: Product[];
} | null> {
  if (!hasSupabaseEnv()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const { data: category, error: catError } = await supabase
    .from("categories")
    .select("*")
    .eq("slug", slug.trim().toLowerCase())
    .eq("is_active", true)
    .maybeSingle();

  if (catError) {
    throw new Error(`Failed to load category: ${catError.message}`);
  }
  if (!category) {
    return null;
  }

  const { data: products, error: prodError } = await supabase
    .from("products")
    .select("*")
    .eq("category_id", category.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (prodError) {
    throw new Error(`Failed to load category products: ${prodError.message}`);
  }

  return {
    category,
    products: products ?? [],
  };
}

export async function getProductBySlug(slug: string): Promise<{
  product: Product;
  category: Category | null;
  related: Product[];
} | null> {
  if (!hasSupabaseEnv()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const { data: product, error: prodError } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug.trim().toLowerCase())
    .eq("is_active", true)
    .maybeSingle();

  if (prodError) {
    throw new Error(`Failed to load product: ${prodError.message}`);
  }
  if (!product) {
    return null;
  }

  const [{ data: category }, { data: related }] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("id", product.category_id)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("products")
      .select("*")
      .eq("category_id", product.category_id)
      .eq("is_active", true)
      .neq("id", product.id)
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  return {
    product,
    category: category ?? null,
    related: related ?? [],
  };
}
