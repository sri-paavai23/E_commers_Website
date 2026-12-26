"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ImageOff,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice, roundCurrency } from "@/lib/format";
import {
  calculateCartItemCount,
  calculateCartTotal,
  getCartItemUnitPrice,
  useCartHydrated,
  useCartStore,
} from "@/store/cart-store";

export function CartPageView() {
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const isHydrated = useCartHydrated();

  if (!isHydrated) {
    return (
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
        <div className="lg:col-span-4">
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  const itemCount = calculateCartItemCount(items);
  const totalAmount = calculateCartTotal(items);

  function handleRemove(productId: string, name: string): void {
    removeItem(productId);
    toast.info(`Removed ${name} from cart`);
  }

  function handleClear(): void {
    clearCart();
    toast.info("Cart cleared");
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-20 text-center">
        <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ShoppingBag className="size-7" aria-hidden="true" />
        </span>
        <h2 className="font-heading text-xl font-semibold text-foreground">
          Your shopping cart is empty
        </h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Explore our categories and add products to your cart whenever you are ready.
        </p>
        <Button render={<Link href="/" />} className="mt-6 rounded-full px-6">
          Browse Storefront
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      <div className="space-y-4 lg:col-span-8">
        {items.map((item) => {
          const unitPrice = getCartItemUnitPrice(item);
          const hasOffer = item.offerPrice !== null && item.offerPrice < item.price;

          return (
            <div
              key={item.productId}
              className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <Link
                href={`/product/${item.slug}`}
                className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <ImageOff
                      className="size-6 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/product/${item.slug}`}
                      className="font-heading text-base font-semibold text-foreground hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {formatPrice(unitPrice)}
                      </span>
                      {hasOffer && (
                        <span className="text-xs text-muted-foreground line-through">
                          {formatPrice(item.price)}
                        </span>
                      )}
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${item.name} from cart`}
                    onClick={() => handleRemove(item.productId, item.name)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-4 pt-1">
                  <div className="flex items-center rounded-lg border border-border">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Decrease quantity of ${item.name}`}
                      onClick={() => {
                        if (item.quantity <= 1) {
                          handleRemove(item.productId, item.name);
                        } else {
                          updateQuantity(item.productId, item.quantity - 1);
                        }
                      }}
                    >
                      <Minus className="size-3.5" aria-hidden="true" />
                    </Button>
                    <span className="min-w-9 text-center font-mono text-sm font-medium">
                      {item.quantity}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Increase quantity of ${item.name}`}
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>

                  <span className="font-heading text-base font-bold text-foreground">
                    {formatPrice(roundCurrency(unitPrice * item.quantity))}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button variant="ghost" render={<Link href="/" />} className="gap-1.5">
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Continue Shopping</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClear}
            className="text-muted-foreground hover:text-destructive"
          >
            Clear Cart
          </Button>
        </div>
      </div>

      <Card className="border-border/80 bg-card shadow-xs lg:sticky lg:top-24 lg:col-span-4">
        <CardHeader>
          <CardTitle className="font-heading text-xl">Order Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Items ({itemCount})</span>
              <span className="font-medium text-foreground">
                {formatPrice(totalAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Account Required</span>
              <span className="font-medium text-foreground">No</span>
            </div>
          </div>

          <Separator />

          <div className="flex items-baseline justify-between">
            <span className="font-heading text-base font-semibold text-foreground">
              Estimated Total
            </span>
            <span className="font-heading text-2xl font-bold text-foreground">
              {formatPrice(totalAmount)}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Final prices and stock availability are verified on the server when you
            submit your order.
          </p>

          <Button
            size="lg"
            render={<Link href="/checkout" />}
            className="h-11 w-full gap-2 rounded-full font-semibold"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
