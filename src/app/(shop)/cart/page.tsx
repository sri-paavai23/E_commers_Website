import type { Metadata } from "next";
import { CartPageView } from "@/components/shop/CartPageView";

export const metadata: Metadata = {
  title: "Shopping Cart",
  description: "Review your selected items before placing your order.",
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="space-y-1">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
          Shopping Cart
        </h1>
        <p className="text-sm text-muted-foreground">
          Update quantities or review items before proceeding to checkout.
        </p>
      </div>

      <CartPageView />
    </div>
  );
}
