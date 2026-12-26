import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/types/database";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
      <Link
        href={`/product/${product.slug}`}
        className="relative aspect-square w-full bg-zinc-100"
      >
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-zinc-400">
            No image
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <Link
            href={`/product/${product.slug}`}
            className="line-clamp-2 font-medium text-zinc-900 hover:text-emerald-700"
          >
            {product.name}
          </Link>
          <p className="mt-1 text-base font-semibold text-zinc-900">
            {formatPrice(Number(product.price))}
          </p>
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
          className="w-full"
        />
      </div>
    </article>
  );
}
