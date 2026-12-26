import type { Metadata } from "next";
import { CheckoutView } from "@/components/shop/CheckoutView";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Enter your delivery details to place your order without creating an account.",
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="space-y-1">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
          Guest Checkout
        </h1>
        <p className="text-sm text-muted-foreground">
          No account or online payment required. Submit your delivery details to receive
          your order confirmation number.
        </p>
      </div>

      <CheckoutView />
    </div>
  );
}
