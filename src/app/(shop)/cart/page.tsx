"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/CartProvider";
import { ImagePlaceholder } from "@/components/ImagePlaceholder";
import { formatPrice } from "@/lib/format";

export default function CartPage() {
  const { items, isReady, totalAmount, updateQuantity, removeItem, clearCart } =
    useCart();

  if (!isReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-stone-500">
        Loading cart...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-stone-200/90 bg-white p-10 shadow-xs">
          <h1 className="font-heading text-2xl font-bold text-zinc-950">
            Your cart is empty
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            Add some products from the shop before placing an order.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-emerald-900 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-950 active:scale-[0.98]"
          >
            Browse Categories
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between border-b border-stone-200/80 pb-4">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-zinc-950">
          Shopping Cart
        </h1>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-medium text-stone-500 transition-colors hover:text-red-600"
        >
          Clear Cart
        </button>
      </div>

      <div className="divide-y divide-stone-200/80 overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs">
        {items.map((item) => (
          <div
            key={item.productId}
            className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-stone-200/70 bg-stone-100">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <ImagePlaceholder compact />
                )}
              </div>
              <div>
                <Link
                  href={`/product/${item.slug}`}
                  className="font-medium text-zinc-900 transition-colors hover:text-emerald-900"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-stone-500 sm:text-sm">
                  {formatPrice(item.price)} each
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div className="inline-flex items-center rounded-xl border border-stone-300 bg-stone-50/70">
                <button
                  type="button"
                  onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                  className="px-3 py-1.5 text-sm font-medium transition-colors hover:text-emerald-900"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="min-w-8 text-center text-sm font-semibold">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                  className="px-3 py-1.5 text-sm font-medium transition-colors hover:text-emerald-900"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <p className="min-w-20 text-right font-semibold text-zinc-950">
                {formatPrice(item.price * item.quantity)}
              </p>

              <button
                type="button"
                onClick={() => removeItem(item.productId)}
                className="text-xs font-medium text-red-600 transition-colors hover:text-red-700 hover:underline"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-xs font-medium tracking-wider text-stone-500 uppercase">
            Estimated Total
          </p>
          <p className="font-heading text-2xl font-bold text-zinc-950">
            {formatPrice(totalAmount)}
          </p>
        </div>
        <Link
          href="/checkout"
          className="rounded-xl bg-emerald-900 px-6 py-3 text-center text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-950 active:scale-[0.98]"
        >
          Proceed to Checkout
        </Link>
      </div>
    </div>
  );
}
