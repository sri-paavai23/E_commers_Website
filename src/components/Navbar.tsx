"use client";

import Link from "next/link";
import { useCart } from "@/components/CartProvider";

export function Navbar({ shopName }: { shopName: string }) {
  const { itemCount, isReady } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="font-heading text-lg font-bold tracking-tight text-zinc-900 sm:text-xl"
        >
          {shopName}
        </Link>

        <nav className="flex items-center gap-4 text-sm font-medium text-zinc-700">
          <Link href="/" className="hover:text-emerald-700">
            Shop
          </Link>
          <Link
            href="/cart"
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-1.5 text-zinc-900 hover:bg-zinc-50"
          >
            <span>Cart</span>
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-700 px-1.5 py-0.5 text-xs font-semibold text-white">
              {isReady ? itemCount : 0}
            </span>
          </Link>
          <Link href="/admin" className="text-xs text-zinc-500 hover:text-zinc-900">
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
