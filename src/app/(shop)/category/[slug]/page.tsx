import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { CategoryPageSkeleton } from "@/app/(shop)/category/[slug]/loading";
import { CategoryCatalogView } from "@/components/shop/CategoryCatalogView";
import { Badge } from "@/components/ui/badge";
import { getCategoryBySlugWithProducts } from "@/lib/catalog";
import { getPublicEnv } from "@/lib/public-env";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryBySlugWithProducts(slug);
  const { NEXT_PUBLIC_SHOP_NAME } = getPublicEnv();

  if (!data) {
    return {
      title: "Category Not Found",
      description: `Browse available collections at ${NEXT_PUBLIC_SHOP_NAME}.`,
    };
  }

  const description =
    data.category.description ||
    `Shop ${data.category.name} products at ${NEXT_PUBLIC_SHOP_NAME}.`;

  return {
    title: data.category.name,
    description,
    openGraph: {
      title: `${data.category.name} | ${NEXT_PUBLIC_SHOP_NAME}`,
      description,
      ...(data.category.imageUrl ? { images: [{ url: data.category.imageUrl }] } : {}),
    },
  };
}

async function CategoryPageContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCategoryBySlugWithProducts(slug);

  if (!data) {
    notFound();
  }

  const { category, products } = data;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <nav aria-label="Breadcrumb">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span>Back to all categories</span>
        </Link>
      </nav>

      <header className="relative overflow-hidden rounded-2xl border border-border/80 bg-card p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {category.name}
              </h1>
              <Badge variant="secondary" className="rounded-full">
                {products.length} {products.length === 1 ? "item" : "items"}
              </Badge>
            </div>
            {category.description && (
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {category.description}
              </p>
            )}
          </div>

          {category.imageUrl && (
            <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted">
              <Image
                src={category.imageUrl}
                alt={category.name}
                fill
                sizes="144px"
                className="object-cover"
              />
            </div>
          )}
        </div>
      </header>

      <CategoryCatalogView categoryName={category.name} products={products} />
    </div>
  );
}

export default function CategoryPage({ params }: CategoryPageProps) {
  return (
    <Suspense fallback={<CategoryPageSkeleton />}>
      <CategoryPageContent params={params} />
    </Suspense>
  );
}
