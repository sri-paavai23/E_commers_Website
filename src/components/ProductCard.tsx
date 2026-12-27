import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ImagePlaceholder } from "@/components/ImagePlaceholder";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/types/database";

export function ProductCard({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_2px_10px_-3px_rgba(24,24,27,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-800/30 hover:shadow-[0_12px_28px_-10px_rgba(6,78,59,0.16)] ${
        compact ? "w-44 shrink-0 snap-start sm:w-48" : ""
      }`}
    >
      <Link
        href={`/product/${product.slug}`}
        className="relative aspect-square w-full overflow-hidden bg-stone-100"
      >
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes={
              compact
                ? "192px"
                : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            }
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <ImagePlaceholder compact={compact} />
        )}
      </Link>

      <div
        className={`flex flex-1 flex-col justify-between gap-2.5 ${
          compact ? "p-3" : "p-3.5 sm:p-4"
        }`}
      >
        <div className="space-y-1.5">
          <Link
            href={`/product/${product.slug}`}
            className={`line-clamp-2 font-medium text-zinc-900 transition-colors hover:text-emerald-900 ${
              compact ? "text-xs sm:text-sm" : "text-sm sm:text-[15px]"
            }`}
          >
            {product.name}
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <p
              className={`font-semibold tracking-tight text-zinc-950 ${
                compact ? "text-sm" : "text-base"
              }`}
            >
              {formatPrice(Number(product.price))}
            </p>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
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
        </div>

        <AddToCartButton
          product={{
            id: product.id,
            slug: product.slug,
            name: product.name,
            price: Number(product.price),
            imageUrl: product.image_url,
            inStock: product.in_stock,
          }}
          className={`w-full ${compact ? "px-3 py-1.5 text-xs" : ""}`}
        />
      </div>
    </article>
  );
}
