"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Download,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Save,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { adminFetch } from "@/lib/auth/client-csrf";
import { getPublicEnv } from "@/lib/public-env";
import { formatPrice, roundCurrency } from "@/lib/format";
import { ORDER_STATUSES, type OrderDTO, type OrderStatus } from "@/types/store";

interface OrderDetailApiResponse {
  ok: boolean;
  data?: {
    order: OrderDTO;
  };
  error?: {
    message: string;
  };
}

interface OrderDetailManagerProps {
  initialOrder: OrderDTO;
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function OrderDetailManager({ initialOrder }: OrderDetailManagerProps) {
  const router = useRouter();
  const { NEXT_PUBLIC_SHOP_NAME } = getPublicEnv();

  const [order, setOrder] = useState<OrderDTO>(initialOrder);
  const [status, setStatus] = useState<OrderStatus>(initialOrder.status);
  const [adminNotes, setAdminNotes] = useState(initialOrder.adminNotes);
  const [isSaving, setIsSaving] = useState(false);

  const phoneDigits = order.customer.phone.replace(/\D/g, "");
  const whatsappMessage = `Hello ${order.customer.name}, thank you for ordering from ${NEXT_PUBLIC_SHOP_NAME}! We received your order ${order.orderNumber} (Total: ${formatPrice(order.totalAmount)}) and are reaching out to confirm your delivery details.`;
  const whatsappUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(whatsappMessage)}`;

  const hasChanges =
    status !== order.status || adminNotes.trim() !== order.adminNotes.trim();

  async function handleSave(): Promise<void> {
    setIsSaving(true);
    try {
      const response = await adminFetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          adminNotes: adminNotes.trim(),
        }),
      });

      const json = (await response.json()) as OrderDetailApiResponse;
      if (!response.ok || !json.ok || !json.data?.order) {
        toast.error(json.error?.message ?? "Failed to update order");
        return;
      }

      setOrder(json.data.order);
      setStatus(json.data.order.status);
      setAdminNotes(json.data.order.adminNotes);
      toast.success(`Updated order ${json.data.order.orderNumber}`);
      router.refresh();
    } catch {
      toast.error("Network error while saving order updates");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span>Back to Orders</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {order.orderNumber}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="text-xs text-muted-foreground">
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            render={<a href={`tel:${phoneDigits}`} />}
            className="gap-1.5 rounded-full"
          >
            <Phone className="size-4" aria-hidden="true" />
            <span>Call customer</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            render={<a href={whatsappUrl} target="_blank" rel="noopener noreferrer" />}
            className="gap-1.5 rounded-full"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            <span>WhatsApp customer</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            render={
              <a
                href={`/api/admin/orders/export?q=${encodeURIComponent(order.orderNumber)}`}
                download={`${order.orderNumber}.csv`}
              />
            }
            className="gap-1.5 rounded-full"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          {/* Ordered Items */}
          <Card className="border-border/80 bg-card shadow-xs">
            <CardHeader>
              <CardTitle className="font-heading text-lg">Order Items</CardTitle>
              <CardDescription>
                Price and product name snapshots captured at purchase time.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-hidden rounded-xl border border-border/70">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.items.map((item, idx) => (
                      <TableRow key={`${item.product}-${idx}`}>
                        <TableCell className="font-medium text-foreground">
                          {item.name}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatPrice(item.price)}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {item.quantity}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatPrice(roundCurrency(item.price * item.quantity))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <Separator />

              <div className="flex items-baseline justify-between px-1">
                <span className="font-heading text-base font-semibold text-foreground">
                  Total Amount
                </span>
                <span className="font-heading text-2xl font-bold text-foreground">
                  {formatPrice(order.totalAmount)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Customer Details & Address */}
          <Card className="border-border/80 bg-card shadow-xs">
            <CardHeader>
              <CardTitle className="font-heading text-lg">
                Customer &amp; Delivery Details
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  <User className="size-3.5" aria-hidden="true" />
                  <span>Contact</span>
                </p>
                <p className="text-sm font-medium text-foreground">
                  {order.customer.name}
                </p>
                <p className="flex items-center gap-1.5 font-mono text-sm text-muted-foreground">
                  <Phone className="size-3.5" aria-hidden="true" />
                  <span>{order.customer.phone}</span>
                </p>
                {order.customer.email && (
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Mail className="size-3.5" aria-hidden="true" />
                    <span>{order.customer.email}</span>
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  <span>Shipping Address</span>
                </p>
                <p className="text-sm leading-relaxed text-foreground">
                  {order.customer.address}
                </p>
                <p className="text-sm text-muted-foreground">
                  {order.customer.city} &mdash;{" "}
                  <span className="font-mono">{order.customer.pincode}</span>
                </p>
              </div>

              {order.note && (
                <div className="rounded-xl border border-border/70 bg-muted/40 p-3.5 sm:col-span-2">
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Customer Note
                  </p>
                  <p className="mt-1 text-sm text-foreground">{order.note}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Status & Internal Admin Notes */}
        <Card className="border-border/80 bg-card shadow-xs lg:sticky lg:top-24 lg:col-span-5">
          <CardHeader>
            <CardTitle className="font-heading text-lg">Order Processing</CardTitle>
            <CardDescription>
              Update order status and record internal call or delivery notes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="detail-status">Order Status</Label>
              <Select
                value={status}
                onValueChange={(val) => {
                  if (ORDER_STATUSES.includes(val as OrderStatus)) {
                    setStatus(val as OrderStatus);
                  }
                }}
              >
                <SelectTrigger id="detail-status" className="w-full">
                  <SelectValue>{status}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ORDER_STATUSES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="detail-admin-notes">Internal Admin Notes</Label>
              <Textarea
                id="detail-admin-notes"
                rows={5}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Call outcome, courier tracking ID, delivery window..."
              />
              <p className="text-xs text-muted-foreground">
                Visible only to store administrators.
              </p>
            </div>

            <Button
              type="button"
              size="lg"
              disabled={isSaving || !hasChanges}
              onClick={handleSave}
              className="w-full gap-2 rounded-full"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Saving Updates...</span>
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden="true" />
                  <span>Save Updates</span>
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
