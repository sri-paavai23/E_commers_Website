"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import { formatPrice } from "@/lib/format";

function OrderSuccessDetails() {
  const { clearCart } = useCart();
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("order");
  const rawTotal = searchParams.get("total");
  const totalAmount = rawTotal ? Number(rawTotal) : null;

  useEffect(() => {
    clearCart();
  }, [clearCart]);

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-700">
        &#10003;
      </div>
      <h1 className="font-heading text-2xl font-bold text-zinc-900">Order placed</h1>
      {orderNumber ? (
        <p className="font-mono text-sm font-semibold text-emerald-700">
          Order #{orderNumber}
        </p>
      ) : null}
      {totalAmount !== null && !Number.isNaN(totalAmount) ? (
        <p className="text-sm text-zinc-600">
          Total: <span className="font-semibold">{formatPrice(totalAmount)}</span>
        </p>
      ) : null}
      <p className="text-sm text-zinc-600">
        Thank you for shopping with us. We have received your order and will contact you
        soon to confirm delivery.
      </p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
      >
        Continue Shopping
      </Link>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500">
            Loading order confirmation...
          </div>
        }
      >
        <OrderSuccessDetails />
      </Suspense>
    </div>
  );
}
