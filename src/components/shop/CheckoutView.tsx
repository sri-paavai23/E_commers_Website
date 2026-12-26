"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ImageOff,
  Loader2,
  Lock,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice, roundCurrency } from "@/lib/format";
import {
  checkoutFormSchema,
  type CheckoutFormFieldValues,
  type CheckoutFormInput,
} from "@/lib/validators/order";
import {
  calculateCartItemCount,
  calculateCartTotal,
  getCartItemUnitPrice,
  useCartHydrated,
  useCartStore,
} from "@/store/cart-store";

interface ApiOrderResponse {
  ok: boolean;
  data?: {
    orderNumber: string;
    totalAmount: number;
  };
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

function createSubmissionToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function CheckoutView() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const isHydrated = useCartHydrated();

  const [serverError, setServerError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);

  const form = useForm<CheckoutFormFieldValues, unknown, CheckoutFormInput>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      customer: {
        name: "",
        phone: "",
        email: "",
        address: "",
        city: "",
        pincode: "",
      },
      note: "",
      honeypot: "",
    },
  });

  if (!isHydrated) {
    return (
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Skeleton className="h-[540px] w-full rounded-2xl" />
        </div>
        <div className="lg:col-span-5">
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (items.length === 0 && !isRedirecting) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-20 text-center">
        <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ShoppingBag className="size-7" aria-hidden="true" />
        </span>
        <h2 className="font-heading text-xl font-semibold text-foreground">
          Your cart is empty
        </h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Add at least one product to your cart before checking out.
        </p>
        <Button render={<Link href="/" />} className="mt-6 rounded-full px-6">
          Browse Storefront
        </Button>
      </div>
    );
  }

  const itemCount = calculateCartItemCount(items);
  const estimatedTotal = calculateCartTotal(items);
  const isBusy = form.formState.isSubmitting || isSubmittingOrder || isRedirecting;

  async function onSubmit(values: CheckoutFormInput): Promise<void> {
    if (isSubmittingOrder || isRedirecting) {
      return;
    }

    setIsSubmittingOrder(true);
    setServerError(null);

    const token = idempotencyKey ?? createSubmissionToken();
    if (!idempotencyKey) {
      setIdempotencyKey(token);
    }

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer: values.customer,
          note: values.note,
          honeypot: values.honeypot,
          idempotencyKey: token,
          items: items.map((item) => ({
            product: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const payload = (await response.json()) as ApiOrderResponse;

      if (!response.ok || !payload.ok || !payload.data) {
        const message =
          payload.error?.message ??
          "Could not place your order. Please check your details and try again.";
        setServerError(message);
        toast.error(message);
        // Generate a fresh token only if server rejected payload (not network timeout)
        if (response.status >= 400 && response.status < 500) {
          setIdempotencyKey(createSubmissionToken());
        }
        return;
      }

      setIsRedirecting(true);
      clearCart();
      toast.success(`Order ${payload.data.orderNumber} placed!`);
      router.replace(`/order-success/${payload.data.orderNumber}`);
    } catch {
      const message = "Network error while submitting your order. Please try again.";
      setServerError(message);
      toast.error(message);
    } finally {
      setIsSubmittingOrder(false);
    }
  }

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      <Card className="border-border/80 bg-card shadow-xs lg:col-span-7">
        <CardHeader>
          <CardTitle className="font-heading text-xl">Delivery Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            {/* Hidden honeypot field to catch automated spam submissions */}
            <div aria-hidden="true" className="hidden">
              <label htmlFor="checkout-website">Website</label>
              <input
                id="checkout-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                {...register("honeypot")}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="customer-name">
                  Full Name <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="customer-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Aarav Sharma"
                  aria-invalid={Boolean(errors.customer?.name)}
                  {...register("customer.name")}
                />
                {errors.customer?.name && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.customer.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customer-phone">
                  Phone Number (10 digits) <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="customer-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="tel"
                  placeholder="9876543210"
                  aria-invalid={Boolean(errors.customer?.phone)}
                  {...register("customer.phone")}
                />
                {errors.customer?.phone && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.customer.phone.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customer-email">Email (Optional)</Label>
                <Input
                  id="customer-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.customer?.email)}
                  {...register("customer.email")}
                />
                {errors.customer?.email && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.customer.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="customer-address">
                  Delivery Address <span aria-hidden="true">*</span>
                </Label>
                <Textarea
                  id="customer-address"
                  rows={3}
                  autoComplete="street-address"
                  placeholder="House / Flat No., Street, Landmark"
                  aria-invalid={Boolean(errors.customer?.address)}
                  {...register("customer.address")}
                />
                {errors.customer?.address && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.customer.address.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customer-city">
                  City <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="customer-city"
                  type="text"
                  autoComplete="address-level2"
                  placeholder="Bengaluru"
                  aria-invalid={Boolean(errors.customer?.city)}
                  {...register("customer.city")}
                />
                {errors.customer?.city && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.customer.city.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customer-pincode">
                  Pincode (6 digits) <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="customer-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="postal-code"
                  placeholder="560001"
                  aria-invalid={Boolean(errors.customer?.pincode)}
                  {...register("customer.pincode")}
                />
                {errors.customer?.pincode && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.customer.pincode.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="order-note">Delivery Note (Optional)</Label>
                <Textarea
                  id="order-note"
                  rows={2}
                  placeholder="Preferred call time or delivery instructions"
                  aria-invalid={Boolean(errors.note)}
                  {...register("note")}
                />
                {errors.note && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.note.message}
                  </p>
                )}
              </div>
            </div>

            <Separator />

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                disabled={isBusy}
                render={<Link href="/cart" />}
                className="gap-1.5"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span>Back to Cart</span>
              </Button>

              <Button
                type="submit"
                size="lg"
                disabled={isBusy}
                className="h-11 gap-2 rounded-full px-8 font-semibold"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Placing Order...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    <span>Place Order</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card shadow-xs lg:sticky lg:top-24 lg:col-span-5">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            Order Summary ({itemCount} {itemCount === 1 ? "item" : "items"})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => {
              const unitPrice = getCartItemUnitPrice(item);
              return (
                <div key={item.productId} className="flex items-center gap-3">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <ImageOff
                          className="size-4 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Qty {item.quantity} &times; {formatPrice(unitPrice)}
                    </p>
                  </div>
                  <span className="font-heading text-sm font-semibold text-foreground">
                    {formatPrice(roundCurrency(unitPrice * item.quantity))}
                  </span>
                </div>
              );
            })}
          </div>

          <Separator />

          <div className="flex items-baseline justify-between">
            <span className="font-heading text-base font-semibold text-foreground">
              Total
            </span>
            <span className="font-heading text-2xl font-bold text-foreground">
              {formatPrice(estimatedTotal)}
            </span>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
            <Lock
              className="mt-0.5 size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              No online payment is collected here. Our team will verify your order and
              contact you to confirm delivery and payment.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
