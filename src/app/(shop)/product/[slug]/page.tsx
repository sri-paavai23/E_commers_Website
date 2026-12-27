import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImagePlaceholder } from "@/components/ImagePlaceholder";
import { ProductCard } from "@/components/ProductCard";
import { ProductPurchaseBox } from "@/components/ProductPurchaseBox";
import { getProductBySlug } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getProductBySlug(slug);

  if (!data) {
    notFound();
  }

  const { product, category, related } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-7 sm:px-6 sm:py-10">
      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-stone-200/90 bg-white p-4 shadow-[0_4px_20px_-6px_rgba(24,24,27,0.07)] sm:p-6 md:grid-cols-2 md:p-8">
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-stone-200/70 bg-stone-100">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
              priority
            />
          ) : (
            <ImagePlaceholder />
          )}
        </div>

        <div className="flex flex-col justify-center space-y-5">
          {category ? (
            <Link
              href={`/category/${category.slug}`}
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-emerald-900 transition-colors hover:bg-stone-100"
            >
              &larr; {category.name}
            </Link>
          ) : null}

          <h1 className="font-heading text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            <p className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              {formatPrice(Number(product.price))}
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                product.in_stock
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-stone-100 text-stone-500"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  product.in_stock ? "bg-emerald-600" : "bg-stone-400"
                }`}
              />
              {product.in_stock ? "In Stock" : "Out of Stock"}
            </span>
          </div>

          {product.description ? (
            <p className="text-sm leading-relaxed whitespace-pre-line text-stone-600 sm:text-base">
              {product.description}
            </p>
          ) : null}

          <div className="pt-1">
            <ProductPurchaseBox
              product={{
                id: product.id,
                slug: product.slug,
                name: product.name,
                price: Number(product.price),
                imageUrl: product.image_url,
                inStock: product.in_stock,
              }}
            />
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="space-y-4 border-t border-stone-200/80 pt-8">
          <h2 className="font-heading text-xl font-bold tracking-tight text-zinc-950">
            Related Products
          </h2>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
