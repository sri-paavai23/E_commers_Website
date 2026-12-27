"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  placeOrderAction,
  type CheckoutActionState,
} from "@/app/(shop)/checkout/actions";
import { useCart } from "@/components/CartProvider";
import { formatPrice } from "@/lib/format";

const initialState: CheckoutActionState = { error: null };

export default function CheckoutPage() {
  const { items, isReady, totalAmount } = useCart();
  const [state, formAction, isPending] = useActionState(placeOrderAction, initialState);

  if (!isReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-stone-500">
        Loading checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-stone-200/90 bg-white p-10 shadow-xs">
          <h1 className="font-heading text-2xl font-bold text-zinc-950">
            No items to check out
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            Add products to your cart first.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-emerald-900 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-950 active:scale-[0.98]"
          >
            Go to Shop
          </Link>
        </div>
      </div>
    );
  }

  const serializedItems = JSON.stringify(
    items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }))
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-stone-200/80 pb-4">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-emerald-800 uppercase">
          Checkout
        </p>
        <h1 className="mt-0.5 font-heading text-2xl font-bold tracking-tight text-zinc-950">
          Place Your Order
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-5">
        <form
          action={formAction}
          className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs md:col-span-3"
        >
          <input type="hidden" name="items" value={serializedItems} />

          {state.error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {state.error}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="customerName"
              className="mb-1 block text-sm font-medium text-zinc-800"
            >
              Full Name *
            </label>
            <input
              id="customerName"
              name="customerName"
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="Aarav Sharma"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm transition-colors focus:border-emerald-800 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="customerPhone"
              className="mb-1 block text-sm font-medium text-zinc-800"
            >
              Phone Number *
            </label>
            <input
              id="customerPhone"
              name="customerPhone"
              type="tel"
              required
              minLength={6}
              maxLength={20}
              placeholder="9876543210"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm transition-colors focus:border-emerald-800 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="customerAddress"
              className="mb-1 block text-sm font-medium text-zinc-800"
            >
              Delivery Address *
            </label>
            <textarea
              id="customerAddress"
              name="customerAddress"
              required
              rows={3}
              minLength={5}
              maxLength={300}
              placeholder="House / Flat No., Street, City, Pincode"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm transition-colors focus:border-emerald-800 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="note"
              className="mb-1 block text-sm font-medium text-zinc-800"
            >
              Order Note (optional)
            </label>
            <textarea
              id="note"
              name="note"
              rows={2}
              maxLength={500}
              placeholder="Preferred delivery time or landmark"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm transition-colors focus:border-emerald-800 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-emerald-900 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-950 active:scale-[0.99] disabled:opacity-60"
          >
            {isPending ? "Placing Order..." : "Place Order"}
          </button>
        </form>

        <aside className="h-fit space-y-4 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs md:col-span-2">
          <h2 className="font-heading text-lg font-semibold text-zinc-950">
            Order Summary
          </h2>
          <ul className="divide-y divide-stone-100 text-sm">
            {items.map((item) => (
              <li
                key={item.productId}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <span className="text-stone-700">
                  {item.name} &times; {item.quantity}
                </span>
                <span className="font-medium text-zinc-950">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-stone-200 pt-3">
            <span className="font-medium text-stone-700">Total</span>
            <span className="font-heading text-xl font-bold text-zinc-950">
              {formatPrice(totalAmount)}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-stone-500">
            No online payment required. Final prices are verified from the database when
            your order is saved.
          </p>
        </aside>
      </div>
    </div>
  );
}
