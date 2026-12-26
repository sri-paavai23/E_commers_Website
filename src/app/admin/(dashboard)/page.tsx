import Link from "next/link";
import type { Types } from "mongoose";
import { ArrowRight, ClipboardList, FolderTree, Package, Sparkles } from "lucide-react";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAdminPageSession } from "@/lib/auth/guard";
import { connectToDatabase } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { Category } from "@/models/Category";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import type { OrderStatus } from "@/types/store";

interface OrderFacetResult {
  totals: Array<{
    totalOrders: number;
    newOrders: number;
  }>;
  latestOrders: Array<{
    _id: Types.ObjectId;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    totalAmount: number;
    status: OrderStatus;
    createdAt: Date;
  }>;
}

interface CountAggResult {
  count: number;
}

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function AdminDashboardPage() {
  await requireAdminPageSession();
  await connectToDatabase();

  const [orderAgg, productAgg, categoryAgg] = await Promise.all([
    Order.aggregate<OrderFacetResult>([
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                newOrders: {
                  $sum: {
                    $cond: [{ $eq: ["$status", "NEW"] }, 1, 0],
                  },
                },
              },
            },
          ],
          latestOrders: [
            { $sort: { createdAt: -1 } },
            { $limit: 5 },
            {
              $project: {
                _id: 1,
                orderNumber: 1,
                customerName: "$customer.name",
                customerPhone: "$customer.phone",
                totalAmount: 1,
                status: 1,
                createdAt: 1,
              },
            },
          ],
        },
      },
    ]),
    Product.aggregate<CountAggResult>([{ $count: "count" }]),
    Category.aggregate<CountAggResult>([{ $count: "count" }]),
  ]);

  const orderTotals = orderAgg[0]?.totals[0];
  const latestOrders = orderAgg[0]?.latestOrders ?? [];
  const totalOrders = orderTotals?.totalOrders ?? 0;
  const newOrders = orderTotals?.newOrders ?? 0;
  const productCount = productAgg[0]?.count ?? 0;
  const categoryCount = categoryAgg[0]?.count ?? 0;

  const stats = [
    {
      label: "Total Orders",
      value: totalOrders,
      href: "/admin/orders",
      icon: ClipboardList,
      hint: "All submitted orders",
    },
    {
      label: "New Orders",
      value: newOrders,
      href: "/admin/orders",
      icon: Sparkles,
      hint: "Awaiting confirmation call",
    },
    {
      label: "Products",
      value: productCount,
      href: "/admin/products",
      icon: Package,
      hint: "Catalog items",
    },
    {
      label: "Categories",
      value: categoryCount,
      href: "/admin/categories",
      icon: FolderTree,
      hint: "Storefront collections",
    },
  ] as const;

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Live store metrics and the 5 most recent customer orders.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="border-border/80 bg-card shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="font-heading text-3xl font-bold text-foreground">
                  {stat.value}
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{stat.hint}</span>
                  <Button
                    variant="ghost"
                    size="xs"
                    render={<Link href={stat.href} />}
                    className="gap-1 text-primary"
                  >
                    <span>Open</span>
                    <ArrowRight className="size-3" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-border/80 bg-card shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="font-heading text-lg">Latest 5 Orders</CardTitle>
            <CardDescription>
              Most recent orders placed on the storefront.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/admin/orders" />}
            className="gap-1.5 rounded-full"
          >
            <span>All Orders</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-xl border border-border/70">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {latestOrders.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      No orders placed yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  latestOrders.map((order) => {
                    const orderId = order._id.toString();
                    return (
                      <TableRow key={orderId}>
                        <TableCell className="font-mono font-semibold">
                          <Link
                            href={`/admin/orders/${orderId}`}
                            className="hover:text-primary hover:underline"
                          >
                            {order.orderNumber}
                          </Link>
                        </TableCell>
                        <TableCell className="font-medium">
                          {order.customerName}
                        </TableCell>
                        <TableCell className="font-mono text-sm text-muted-foreground">
                          {order.customerPhone}
                        </TableCell>
                        <TableCell className="font-heading font-semibold">
                          {formatPrice(order.totalAmount)}
                        </TableCell>
                        <TableCell>
                          <OrderStatusBadge status={order.status} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDateTime(order.createdAt)}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
