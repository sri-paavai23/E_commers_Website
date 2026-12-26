"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Store } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { getPublicEnv } from "@/lib/public-env";

const emptySubscribe = (): (() => void) => () => {};

export function Footer() {
  const { NEXT_PUBLIC_SHOP_NAME } = getPublicEnv();
  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => 2026
  );

  return (
    <footer id="about" className="mt-auto border-t border-border bg-muted/40">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-start">
          <div className="max-w-sm space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-heading text-base font-semibold text-foreground"
            >
              <Store className="size-4 text-primary" aria-hidden="true" />
              <span>{NEXT_PUBLIC_SHOP_NAME}</span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Thoughtfully curated essentials, built for everyday durability. Direct
              ordering with no account required.
            </p>
          </div>

          <div className="flex flex-wrap gap-8 text-sm">
            <div className="space-y-2">
              <p className="font-heading font-medium text-foreground">Storefront</p>
              <ul className="space-y-1.5 text-muted-foreground">
                <li>
                  <Link
                    href="/"
                    className="transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    All Products
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#categories"
                    className="transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    Categories
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="font-heading font-medium text-foreground">Management</p>
              <ul className="space-y-1.5 text-muted-foreground">
                <li>
                  <Link
                    href="/admin"
                    className="transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    Admin Panel
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <Separator className="my-6" />

        <div className="flex flex-col items-start justify-between gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            &copy; {year} {NEXT_PUBLIC_SHOP_NAME}. All rights reserved.
          </p>
          <p>Guest checkout &middot; Cash / invoice on confirmation</p>
        </div>
      </div>
    </footer>
  );
}
