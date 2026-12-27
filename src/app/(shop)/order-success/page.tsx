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
    <div className="space-y-4 rounded-3xl border border-stone-200/90 bg-white p-8 shadow-[0_6px_28px_-8px_rgba(6,78,59,0.14)] sm:p-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-xl font-bold text-emerald-800">
        &#10003;
      </div>
      <h1 className="font-heading text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
        Order placed
      </h1>
      {orderNumber ? (
        <p className="inline-block rounded-full bg-emerald-50 px-3.5 py-1 font-mono text-sm font-semibold text-emerald-800">
          Order #{orderNumber}
        </p>
      ) : null}
      {totalAmount !== null && !Number.isNaN(totalAmount) ? (
        <p className="text-sm text-stone-600">
          Total:{" "}
          <span className="font-semibold text-zinc-950">
            {formatPrice(totalAmount)}
          </span>
        </p>
      ) : null}
      <p className="text-sm leading-relaxed text-stone-600">
        Thank you for shopping with us. We have received your order and will contact you
        soon to confirm delivery.
      </p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-xl bg-emerald-900 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-950 active:scale-[0.98]"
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
          <div className="rounded-3xl border border-stone-200/90 bg-white p-8 text-sm text-stone-500">
            Loading order confirmation...
          </div>
        }
      >
        <OrderSuccessDetails />
      </Suspense>
    </div>
  );
}
