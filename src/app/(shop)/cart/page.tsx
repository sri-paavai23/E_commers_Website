"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/CartProvider";
import { formatPrice } from "@/lib/format";

export default function CartPage() {
  const { items, isReady, totalAmount, updateQuantity, removeItem, clearCart } =
    useCart();

  if (!isReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-zinc-500">
        Loading cart...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-zinc-900">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Add some products from the shop before placing an order.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
        >
          Browse Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold text-zinc-900">Shopping Cart</h1>
        <button
          type="button"
          onClick={clearCart}
          className="text-sm text-zinc-500 hover:text-red-600"
        >
          Clear Cart
        </button>
      </div>

      <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
        {items.map((item) => (
          <div
            key={item.productId}
            className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : null}
              </div>
              <div>
                <Link
                  href={`/product/${item.slug}`}
                  className="font-medium text-zinc-900 hover:text-emerald-700"
                >
                  {item.name}
                </Link>
                <p className="text-sm text-zinc-500">{formatPrice(item.price)} each</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div className="inline-flex items-center rounded-lg border border-zinc-300">
                <button
                  type="button"
                  onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                  className="px-2.5 py-1 text-sm font-medium"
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
                  className="px-2.5 py-1 text-sm font-medium"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <p className="min-w-20 text-right font-semibold text-zinc-900">
                {formatPrice(item.price * item.quantity)}
              </p>

              <button
                type="button"
                onClick={() => removeItem(item.productId)}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-stretch justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-zinc-500">Estimated Total</p>
          <p className="text-2xl font-bold text-zinc-900">{formatPrice(totalAmount)}</p>
        </div>
        <Link
          href="/checkout"
          className="rounded-lg bg-emerald-700 px-6 py-3 text-center text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Proceed to Checkout
        </Link>
      </div>
    </div>
  );
}
