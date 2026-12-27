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
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-6 sm:px-6 sm:py-10">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-100 shadow-xs">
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
              className="text-sm font-medium text-emerald-700 hover:underline"
            >
              &larr; {category.name}
            </Link>
          ) : null}

          <h1 className="font-heading text-2xl font-bold text-zinc-900 sm:text-3xl">
            {product.name}
          </h1>

          <div className="flex items-center gap-3">
            <p className="text-2xl font-bold text-zinc-900">
              {formatPrice(Number(product.price))}
            </p>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                product.in_stock
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-zinc-200 text-zinc-600"
              }`}
            >
              {product.in_stock ? "In Stock" : "Out of Stock"}
            </span>
          </div>

          {product.description ? (
            <p className="leading-relaxed whitespace-pre-line text-zinc-600">
              {product.description}
            </p>
          ) : null}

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

      {related.length > 0 ? (
        <section className="space-y-4 border-t border-zinc-200 pt-8">
          <h2 className="font-heading text-xl font-bold text-zinc-900">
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
