import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryGrid } from "@/components/shop/CategoryGrid";
import { CategoryProductSections } from "@/components/shop/CategoryProductSections";
import { FeaturedProductsStrip } from "@/components/shop/FeaturedProductsStrip";
import { HeroSection } from "@/components/shop/HeroSection";
import { HomeCatalogSkeleton } from "@/app/(shop)/loading";
import {
  getActiveCategories,
  getActiveCategoriesWithProducts,
  getFeaturedProducts,
} from "@/lib/catalog";
import { getPublicEnv } from "@/lib/public-env";

const publicEnv = getPublicEnv();

export const metadata: Metadata = {
  title: `${publicEnv.NEXT_PUBLIC_SHOP_NAME} — Curated Everyday Essentials`,
  description:
    "Browse curated categories and products. Add items to your cart and place an order in moments without creating an account.",
  openGraph: {
    title: publicEnv.NEXT_PUBLIC_SHOP_NAME,
    description:
      "Browse curated categories and products with fast, account-free guest ordering.",
    type: "website",
  },
};

async function HomeCatalogContent() {
  const [categories, featuredProducts, categoriesWithProducts] = await Promise.all([
    getActiveCategories(),
    getFeaturedProducts(4),
    getActiveCategoriesWithProducts(),
  ]);

  return (
    <div className="space-y-16">
      <section id="categories" className="space-y-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
            Shop by Category
          </h2>
          <p className="text-sm text-muted-foreground">
            Explore collections curated by the shop.
          </p>
        </div>
        <CategoryGrid categories={categories} />
      </section>

      <FeaturedProductsStrip products={featuredProducts} />

      <CategoryProductSections categories={categoriesWithProducts} />
    </div>
  );
}

export default function ShopHomePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <HeroSection shopName={publicEnv.NEXT_PUBLIC_SHOP_NAME} />
      <Suspense fallback={<HomeCatalogSkeleton />}>
        <HomeCatalogContent />
      </Suspense>
    </div>
  );
}
