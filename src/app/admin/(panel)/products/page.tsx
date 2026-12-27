import { ProductManager } from "@/components/admin/ProductManager";
import { requireAdmin } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();

  const supabase = await createServerSupabaseClient();
  const [{ data: products, error: prodError }, { data: categories, error: catError }] =
    await Promise.all([
      supabase.from("products").select("*").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("name", { ascending: true }),
    ]);

  if (prodError || catError) {
    throw new Error(
      prodError?.message ?? catError?.message ?? "Failed to load admin products"
    );
  }

  return <ProductManager products={products ?? []} categories={categories ?? []} />;
}
