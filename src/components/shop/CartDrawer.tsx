"use client";

import Image from "next/image";
import Link from "next/link";
import { ImageOff, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatPrice, roundCurrency } from "@/lib/format";
import {
  calculateCartItemCount,
  calculateCartTotal,
  getCartItemUnitPrice,
  useCartHydrated,
  useCartStore,
} from "@/store/cart-store";

export function CartDrawer() {
  const items = useCartStore((state) => state.items);
  const isOpen = useCartStore((state) => state.isOpen);
  const setOpen = useCartStore((state) => state.setOpen);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const isHydrated = useCartHydrated();

  const safeItems = isHydrated ? items : [];
  const itemCount = calculateCartItemCount(safeItems);
  const subtotal = calculateCartTotal(safeItems);

  function handleRemoveItem(productId: string, name: string): void {
    removeItem(productId);
    toast.info(`Removed ${name} from cart`);
  }

  function handleClearCart(): void {
    clearCart();
    toast.info("Cart cleared");
  }

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="flex items-center gap-2 font-heading text-lg">
            <ShoppingBag className="size-5 text-primary" aria-hidden="true" />
            <span>Your Cart ({itemCount})</span>
          </SheetTitle>
          <SheetDescription>
            Saved in your browser. Final totals are verified on order placement.
          </SheetDescription>
        </SheetHeader>

        {safeItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShoppingBag className="size-6" aria-hidden="true" />
            </span>
            <p className="font-heading text-base font-medium text-foreground">
              Your cart is empty
            </p>
            <p className="max-w-xs text-sm text-muted-foreground">
              Browse our categories and add products to begin your order.
            </p>
            <SheetClose
              render={<Button variant="outline" className="mt-2 rounded-full" />}
            >
              Continue Shopping
            </SheetClose>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {safeItems.map((item) => {
                const effectivePrice = getCartItemUnitPrice(item);

                return (
                  <div
                    key={item.productId}
                    className="flex gap-3.5 rounded-xl border border-border/70 bg-card p-3"
                  >
                    <SheetClose
                      render={
                        <Link
                          href={`/product/${item.slug}`}
                          className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted"
                        />
                      }
                    >
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ImageOff
                            className="size-5 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </div>
                      )}
                    </SheetClose>

                    <div className="flex flex-1 flex-col justify-between gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <SheetClose
                            render={
                              <Link
                                href={`/product/${item.slug}`}
                                className="line-clamp-1 text-sm font-medium text-foreground hover:text-primary"
                              />
                            }
                          >
                            {item.name}
                          </SheetClose>
                          <p className="text-xs text-muted-foreground">
                            {formatPrice(effectivePrice)} each
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Remove ${item.name} from cart`}
                          onClick={() => handleRemoveItem(item.productId, item.name)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-lg border border-border">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Decrease quantity of ${item.name}`}
                            onClick={() => {
                              if (item.quantity <= 1) {
                                handleRemoveItem(item.productId, item.name);
                              } else {
                                updateQuantity(item.productId, item.quantity - 1);
                              }
                            }}
                          >
                            <Minus className="size-3" aria-hidden="true" />
                          </Button>
                          <span className="min-w-7 text-center font-mono text-xs font-medium">
                            {item.quantity}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Increase quantity of ${item.name}`}
                            onClick={() =>
                              updateQuantity(item.productId, item.quantity + 1)
                            }
                          >
                            <Plus className="size-3" aria-hidden="true" />
                          </Button>
                        </div>

                        <span className="font-heading text-sm font-semibold text-foreground">
                          {formatPrice(roundCurrency(effectivePrice * item.quantity))}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <SheetFooter className="border-t border-border bg-muted/20 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Estimated Subtotal</span>
                <span className="font-heading text-lg font-bold text-foreground">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <Separator className="my-2" />
              <div className="flex flex-col gap-2">
                <SheetClose
                  render={
                    <Button
                      size="lg"
                      render={<Link href="/checkout" />}
                      className="w-full rounded-full"
                    />
                  }
                >
                  Proceed to Checkout
                </SheetClose>
                <div className="flex items-center justify-between gap-2">
                  <SheetClose
                    render={
                      <Button
                        variant="outline"
                        size="sm"
                        render={<Link href="/cart" />}
                        className="flex-1 rounded-full"
                      />
                    }
                  >
                    View Full Cart
                  </SheetClose>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearCart}
                    className="text-muted-foreground"
                  >
                    Clear Cart
                  </Button>
                </div>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
