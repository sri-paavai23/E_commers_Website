"use client";

import Link from "next/link";
import { Menu, ShoppingBag, Store } from "lucide-react";
import { ThemeToggle } from "@/components/shop/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getPublicEnv } from "@/lib/public-env";
import {
  calculateCartItemCount,
  useCartHydrated,
  useCartStore,
} from "@/store/cart-store";

const NAV_LINKS = [
  { href: "/", label: "Shop" },
  { href: "/#categories", label: "Categories" },
  { href: "/cart", label: "Cart" },
] as const;

export function Navbar() {
  const { NEXT_PUBLIC_SHOP_NAME } = getPublicEnv();
  const items = useCartStore((state) => state.items);
  const setOpen = useCartStore((state) => state.setOpen);
  const isHydrated = useCartHydrated();

  const totalQuantity = isHydrated ? calculateCartItemCount(items) : 0;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Sheet>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open navigation menu"
                />
              }
            >
              <Menu className="size-5" aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 font-heading">
                  <Store className="size-4 text-primary" aria-hidden="true" />
                  {NEXT_PUBLIC_SHOP_NAME}
                </SheetTitle>
              </SheetHeader>
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-1 px-4 pt-2"
              >
                {NAV_LINKS.map((link) => (
                  <SheetClose
                    key={link.href}
                    render={
                      <Link
                        href={link.href}
                        className="rounded-md px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      />
                    }
                  >
                    {link.label}
                  </SheetClose>
                ))}
                <SheetClose
                  render={
                    <Link
                      href="/admin"
                      className="mt-2 rounded-md border border-border px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    />
                  }
                >
                  Admin Portal
                </SheetClose>
              </nav>
            </SheetContent>
          </Sheet>

          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-md font-heading text-lg font-semibold tracking-tight text-foreground transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Store className="size-4" aria-hidden="true" />
            </span>
            <span>{NEXT_PUBLIC_SHOP_NAME}</span>
          </Link>
        </div>

        <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(true)}
            aria-label={`Open shopping cart with ${totalQuantity} item${totalQuantity === 1 ? "" : "s"}`}
            className="relative gap-2 rounded-full px-3.5"
          >
            <ShoppingBag className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            <Badge
              variant="secondary"
              className="min-w-5 justify-center rounded-full px-1.5 font-mono text-xs"
            >
              {totalQuantity}
            </Badge>
          </Button>
        </div>
      </div>
    </header>
  );
}
