import type { MetadataRoute } from "next";
import { connectToDatabase } from "@/lib/db";
import { getPublicEnv } from "@/lib/public-env";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  const baseUrl = NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      changeFrequency: "daily",
      priority: 1,
    },
  ];

  if (!process.env.MONGODB_URI && process.env.NEXT_PHASE === "phase-production-build") {
    return staticEntries;
  }

  try {
    await connectToDatabase();

    const activeCategories = await Category.find({ isActive: true })
      .select("_id slug updatedAt")
      .lean();

    const activeCategoryIds = activeCategories.map((c) => c._id);
    const activeProducts =
      activeCategoryIds.length > 0
        ? await Product.find({
            category: { $in: activeCategoryIds },
            isActive: true,
          })
            .select("slug updatedAt")
            .lean()
        : [];

    const categoryEntries: MetadataRoute.Sitemap = activeCategories.map((cat) => ({
      url: `${baseUrl}/category/${cat.slug}`,
      lastModified: cat.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    const productEntries: MetadataRoute.Sitemap = activeProducts.map((prod) => ({
      url: `${baseUrl}/product/${prod.slug}`,
      lastModified: prod.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    return [...staticEntries, ...categoryEntries, ...productEntries];
  } catch {
    return staticEntries;
  }
}
