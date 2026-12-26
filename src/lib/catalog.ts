import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { connectToDatabase } from "@/lib/db";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { serializeCategory, serializeProduct } from "@/models/serializers";
import type { CategoryDTO, CategoryWithProductsDTO, ProductDTO } from "@/types/store";

function shouldSkipBuildTimeQuery(): boolean {
  return (
    !process.env.MONGODB_URI && process.env.NEXT_PHASE === "phase-production-build"
  );
}

export interface CategorySummaryDTO extends CategoryDTO {
  productCount: number;
}

/**
 * Fetches all active categories ordered by sortOrder ascending, then name ascending.
 */
export async function getActiveCategories(): Promise<CategorySummaryDTO[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.categories);

  if (shouldSkipBuildTimeQuery()) {
    return [];
  }

  await connectToDatabase();

  const categories = await Category.find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .exec();

  if (categories.length === 0) {
    return [];
  }

  const counts = await Product.aggregate<{ _id: string; count: number }>([
    { $match: { isActive: true } },
    { $group: { _id: { $toString: "$category" }, count: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((entry) => [entry._id, entry.count]));

  return categories.map((doc) => {
    const serialized = serializeCategory(doc);
    return {
      ...serialized,
      productCount: countMap.get(serialized.id) ?? 0,
    };
  });
}

/**
 * Fetches active categories together with their active products for the storefront home page.
 */
export async function getActiveCategoriesWithProducts(): Promise<
  CategoryWithProductsDTO[]
> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.categories, CACHE_TAGS.products);

  if (shouldSkipBuildTimeQuery()) {
    return [];
  }

  await connectToDatabase();

  const categories = await Category.find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .exec();

  if (categories.length === 0) {
    return [];
  }

  const categoryIds = categories.map((c) => c._id);
  const products = await Product.find({
    category: { $in: categoryIds },
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .exec();

  const productsByCategory = new Map<string, ProductDTO[]>();
  for (const prodDoc of products) {
    const dto = serializeProduct(prodDoc);
    const list = productsByCategory.get(dto.category) ?? [];
    list.push(dto);
    productsByCategory.set(dto.category, list);
  }

  return categories.map((catDoc) => {
    const catDto = serializeCategory(catDoc);
    return {
      ...catDto,
      products: productsByCategory.get(catDto.id) ?? [],
    };
  });
}

/**
 * Fetches featured/promotional active in-stock products across active categories.
 */
export async function getFeaturedProducts(limit = 8): Promise<ProductDTO[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.products);

  if (shouldSkipBuildTimeQuery()) {
    return [];
  }

  await connectToDatabase();

  const activeCategoryIds = await Category.find({ isActive: true })
    .distinct("_id")
    .exec();

  if (activeCategoryIds.length === 0) {
    return [];
  }

  const products = await Product.find({
    category: { $in: activeCategoryIds },
    isActive: true,
    inStock: true,
  })
    .sort({ offerPrice: -1, createdAt: -1 })
    .limit(limit)
    .exec();

  return products.map(serializeProduct);
}

export interface CategoryPageData {
  category: CategoryDTO;
  products: ProductDTO[];
}

/**
 * Fetches an active category by slug along with all of its active products.
 * Returns null if not found or inactive.
 */
export async function getCategoryBySlugWithProducts(
  slug: string
): Promise<CategoryPageData | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.catalog,
    CACHE_TAGS.categories,
    CACHE_TAGS.products,
    CACHE_TAGS.category(slug)
  );

  if (shouldSkipBuildTimeQuery()) {
    return null;
  }

  await connectToDatabase();

  const categoryDoc = await Category.findOne({
    slug: slug.trim().toLowerCase(),
    isActive: true,
  }).exec();

  if (!categoryDoc) {
    return null;
  }

  const productDocs = await Product.find({
    category: categoryDoc._id,
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .exec();

  return {
    category: serializeCategory(categoryDoc),
    products: productDocs.map(serializeProduct),
  };
}

export interface ProductDetailPageData {
  product: ProductDTO;
  category: CategoryDTO;
  relatedProducts: ProductDTO[];
}

/**
 * Fetches an active product by slug, its active parent category, and up to 4 related products
 * from the same category. Returns null if the product or its category is missing or inactive.
 */
export async function getProductBySlugWithRelated(
  slug: string
): Promise<ProductDetailPageData | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.catalog,
    CACHE_TAGS.categories,
    CACHE_TAGS.products,
    CACHE_TAGS.product(slug)
  );

  if (shouldSkipBuildTimeQuery()) {
    return null;
  }

  await connectToDatabase();

  const productDoc = await Product.findOne({
    slug: slug.trim().toLowerCase(),
    isActive: true,
  }).exec();

  if (!productDoc) {
    return null;
  }

  const categoryDoc = await Category.findOne({
    _id: productDoc.category,
    isActive: true,
  }).exec();

  if (!categoryDoc) {
    return null;
  }

  const relatedDocs = await Product.find({
    category: categoryDoc._id,
    _id: { $ne: productDoc._id },
    isActive: true,
  })
    .sort({ inStock: -1, createdAt: -1 })
    .limit(4)
    .exec();

  return {
    product: serializeProduct(productDoc),
    category: serializeCategory(categoryDoc),
    relatedProducts: relatedDocs.map(serializeProduct),
  };
}
