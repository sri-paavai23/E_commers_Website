"use client";

import Link from "next/link";
import { useCart } from "@/components/CartProvider";

export function Navbar({ shopName }: { shopName: string }) {
  const { itemCount, isReady } = useCart();
  const initial = shopName.trim().charAt(0).toUpperCase() || "A";

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/90 bg-white/90 shadow-[0_2px_16px_-6px_rgba(24,24,27,0.08)] backdrop-blur-md">
      <div className="h-1 w-full bg-gradient-to-r from-emerald-950 via-emerald-800 to-teal-700" />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-3.5">
        <Link
          href="/"
          className="group flex items-center gap-3 rounded-xl py-0.5 transition-opacity hover:opacity-90"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-900 to-emerald-700 font-heading text-base font-bold text-white shadow-sm ring-1 ring-emerald-950/10 transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10 sm:text-lg"
          >
            {initial}
          </span>
          <span className="flex flex-col">
            <span className="font-heading text-lg font-bold tracking-tight text-zinc-950 sm:text-xl">
              {shopName}
            </span>
            <span className="hidden text-[10px] font-semibold tracking-[0.18em] text-emerald-800/75 uppercase sm:block">
              Curated Goods
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-2.5 text-sm font-medium text-zinc-700 sm:gap-3.5">
          <Link
            href="/cart"
            aria-label={`Shopping cart with ${isReady ? itemCount : 0} items`}
            className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50/90 px-3.5 py-1.5 text-zinc-900 shadow-2xs transition-all duration-150 hover:border-emerald-800/40 hover:bg-white hover:shadow-xs active:scale-[0.97]"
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
              className="h-4 w-4 text-emerald-800"
            >
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
            <span className="hidden text-xs font-semibold tracking-wide text-zinc-700 sm:inline">
              Cart
            </span>
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-900 px-1.5 py-0.5 text-[11px] font-semibold text-white">
              {isReady ? itemCount : 0}
            </span>
          </Link>

          <Link
            href="/admin"
            className="rounded-full px-3 py-1.5 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-zinc-900"
          >
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
