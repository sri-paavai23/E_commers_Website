"use client";

import Link from "next/link";
import { useCart } from "@/components/CartProvider";

export function Navbar({ shopName }: { shopName: string }) {
  const { itemCount, isReady } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="font-heading text-lg font-bold tracking-tight text-zinc-900 transition-opacity hover:opacity-80 sm:text-xl"
        >
          {shopName}
        </Link>

        <nav className="flex items-center gap-3 text-sm font-medium text-zinc-700 sm:gap-4">
          <Link
            href="/cart"
            aria-label={`Shopping cart with ${isReady ? itemCount : 0} items`}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-zinc-900 shadow-2xs transition-all duration-150 hover:border-emerald-600/40 hover:bg-zinc-50 active:scale-[0.97]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-4 w-4 text-emerald-700"
            >
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-700 px-1.5 py-0.5 text-xs font-semibold text-white">
              {isReady ? itemCount : 0}
            </span>
          </Link>

          <Link
            href="/admin"
            className="rounded-lg px-2 py-1 text-xs text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
