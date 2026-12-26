import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CheckCircle2, MessageCircle, ShoppingBag } from "lucide-react";
import { OrderSuccessSkeleton } from "@/app/(shop)/order-success/[orderNumber]/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { connectToDatabase } from "@/lib/db";
import { formatPrice, roundCurrency } from "@/lib/format";
import { buildOrderWhatsAppLink } from "@/lib/notifications";
import { Order } from "@/models/Order";

interface OrderSuccessPageProps {
  params: Promise<{ orderNumber: string }>;
}

export const metadata: Metadata = {
  title: "Order Confirmed",
  description: "Your order has been received.",
  robots: {
    index: false,
    follow: false,
  },
};

const ORDER_NUMBER_REGEX = /^ORD-\d{4,}$/;

async function OrderSuccessContent({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  await connection();

  const { orderNumber } = await params;
  const normalizedOrderNumber = orderNumber.trim().toUpperCase();

  if (!ORDER_NUMBER_REGEX.test(normalizedOrderNumber)) {
    notFound();
  }

  await connectToDatabase();

  const order = await Order.findOne({ orderNumber: normalizedOrderNumber })
    .select("orderNumber items totalAmount status createdAt")
    .lean();

  if (!order) {
    notFound();
  }

  const whatsappLink = buildOrderWhatsAppLink(order.orderNumber, order.totalAmount);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:py-16">
      <Card className="border-border/80 bg-card shadow-sm">
        <CardHeader className="items-center space-y-4 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-accent text-primary">
            <CheckCircle2 className="size-9" aria-hidden="true" />
          </span>

          <div className="space-y-2">
            <Badge
              variant="secondary"
              className="rounded-full px-3.5 py-1 font-mono text-xs"
            >
              Order #{order.orderNumber}
            </Badge>
            <CardTitle className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
              Order Received
            </CardTitle>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Thank you! Our team will contact you shortly to confirm your order.
            </p>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <Separator />

          <div className="space-y-3">
            <h2 className="font-heading text-sm font-semibold tracking-wide text-foreground uppercase">
              Items Ordered
            </h2>
            <ul className="space-y-2.5 text-sm">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.product.toString()}-${idx}`}
                  className="flex items-center justify-between gap-4"
                >
                  <span className="text-foreground">
                    {item.name}{" "}
                    <span className="text-muted-foreground">
                      &times; {item.quantity}
                    </span>
                  </span>
                  <span className="font-medium text-foreground">
                    {formatPrice(roundCurrency(item.price * item.quantity))}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <Separator />

          <div className="flex items-baseline justify-between">
            <span className="font-heading text-base font-semibold text-foreground">
              Total Amount
            </span>
            <span className="font-heading text-2xl font-bold text-foreground">
              {formatPrice(order.totalAmount)}
            </span>
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Button
              size="lg"
              render={<Link href="/" />}
              className="flex-1 gap-2 rounded-full"
            >
              <ShoppingBag className="size-4" aria-hidden="true" />
              <span>Continue Shopping</span>
            </Button>

            {whatsappLink && (
              <Button
                size="lg"
                variant="outline"
                render={
                  <a href={whatsappLink} target="_blank" rel="noopener noreferrer" />
                }
                className="flex-1 gap-2 rounded-full"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>Message on WhatsApp</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function OrderSuccessPage({ params }: OrderSuccessPageProps) {
  return (
    <Suspense fallback={<OrderSuccessSkeleton />}>
      <OrderSuccessContent params={params} />
    </Suspense>
  );
}
