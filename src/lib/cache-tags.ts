import { revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  catalog: "catalog",
  categories: "categories",
  products: "products",
  category: (slug: string): string => `category:${slug}`,
  product: (slug: string): string => `product:${slug}`,
} as const;

/**
 * Invalidates storefront catalog caches when admin creates, updates, or deletes data.
 */
export function revalidateCatalogCache(
  categorySlug?: string,
  productSlug?: string
): void {
  revalidateTag(CACHE_TAGS.catalog, "max");
  revalidateTag(CACHE_TAGS.categories, "max");
  revalidateTag(CACHE_TAGS.products, "max");
  if (categorySlug) {
    revalidateTag(CACHE_TAGS.category(categorySlug), "max");
  }
  if (productSlug) {
    revalidateTag(CACHE_TAGS.product(productSlug), "max");
  }
}
