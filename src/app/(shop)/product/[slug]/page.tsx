import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { ProductPageSkeleton } from "@/app/(shop)/product/[slug]/loading";
import { ProductCard } from "@/components/shop/ProductCard";
import { ProductDetailView } from "@/components/shop/ProductDetailView";
import { getProductBySlugWithRelated } from "@/lib/catalog";
import { getPublicEnv } from "@/lib/public-env";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductBySlugWithRelated(slug);
  const { NEXT_PUBLIC_SHOP_NAME } = getPublicEnv();

  if (!data) {
    return {
      title: "Product Not Found",
      description: `Browse curated products at ${NEXT_PUBLIC_SHOP_NAME}.`,
    };
  }

  const { product } = data;
  const primaryImage = product.images[0]?.url;

  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: {
      title: `${product.name} | ${NEXT_PUBLIC_SHOP_NAME}`,
      description: product.description.slice(0, 160),
      ...(primaryImage ? { images: [{ url: primaryImage }] } : {}),
    },
  };
}

async function ProductPageContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getProductBySlugWithRelated(slug);

  if (!data) {
    notFound();
  }

  const { product, category, relatedProducts } = data;
  const { NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_CURRENCY_CODE } = getPublicEnv();
  const baseUrl = NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  const effectivePrice =
    product.offerPrice !== null && product.offerPrice < product.price
      ? product.offerPrice
      : product.price;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.slug,
    category: category.name,
    image: product.images.map((img) => img.url),
    url: `${baseUrl}/product/${product.slug}`,
    offers: {
      "@type": "Offer",
      url: `${baseUrl}/product/${product.slug}`,
      priceCurrency: NEXT_PUBLIC_CURRENCY_CODE,
      price: effectivePrice.toFixed(2),
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <script type="application/ld+json">
        {JSON.stringify(productJsonLd).replace(/</g, "\\u003c")}
      </script>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
      >
        <Link
          href="/"
          className="rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Home
        </Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <Link
          href={`/category/${category.slug}`}
          className="rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {category.name}
        </Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <span className="truncate font-medium text-foreground">{product.name}</span>
      </nav>

      <ProductDetailView product={product} category={category} />

      {relatedProducts.length > 0 && (
        <section className="space-y-6 border-t border-border/80 pt-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-2xl font-semibold text-foreground">
                More in {category.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                Related items from the same collection.
              </p>
            </div>
            <Link
              href={`/category/${category.slug}`}
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((related, index) => (
              <ProductCard key={related.id} product={related} index={index} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductPageContent params={params} />
    </Suspense>
  );
}
