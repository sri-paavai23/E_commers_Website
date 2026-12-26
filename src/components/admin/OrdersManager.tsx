"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { adminFetch } from "@/lib/auth/client-csrf";
import { formatPrice } from "@/lib/format";
import { ORDER_STATUSES, type OrderDTO, type OrderStatus } from "@/types/store";

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface OrdersApiResponse {
  ok: boolean;
  data?: {
    orders: OrderDTO[];
    pagination: PaginationInfo;
  };
  error?: {
    message: string;
  };
}

interface OrdersManagerProps {
  initialOrders: OrderDTO[];
  initialPagination: PaginationInfo;
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function OrdersManager({
  initialOrders,
  initialPagination,
}: OrdersManagerProps) {
  const [orders, setOrders] = useState<OrderDTO[]>(initialOrders);
  const [pagination, setPagination] = useState<PaginationInfo>(initialPagination);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const isFirstRender = useRef(true);

  const buildFilterParams = useCallback(
    (includePaging: boolean): URLSearchParams => {
      const params = new URLSearchParams();
      if (includePaging) {
        params.set("page", String(page));
        params.set("limit", "10");
      }
      if (statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }
      if (searchQuery.trim()) {
        params.set("q", searchQuery.trim());
      }
      if (fromDate) {
        params.set("from", fromDate);
      }
      if (toDate) {
        params.set("to", toDate);
      }
      return params;
    },
    [page, statusFilter, searchQuery, fromDate, toDate]
  );

  const fetchOrders = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const params = buildFilterParams(true);
      const response = await adminFetch(`/api/admin/orders?${params.toString()}`);
      const json = (await response.json()) as OrdersApiResponse;
      if (response.ok && json.ok && json.data) {
        setOrders(json.data.orders);
        setPagination(json.data.pagination);
      } else {
        toast.error(json.error?.message ?? "Failed to load orders");
      }
    } catch {
      toast.error("Failed to fetch orders");
    } finally {
      setIsLoading(false);
    }
  }, [buildFilterParams]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      void fetchOrders();
    }, 250);

    return () => clearTimeout(timer);
  }, [fetchOrders]);

  function handleResetFilters(): void {
    setSearchQuery("");
    setStatusFilter("ALL");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "ALL" ||
    fromDate !== "" ||
    toDate !== "";

  const exportUrl = `/api/admin/orders/export?${buildFilterParams(false).toString()}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Orders
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage incoming customer orders, statuses, and follow-ups.
          </p>
        </div>

        <Button
          variant="outline"
          render={<a href={exportUrl} download="orders-export.csv" />}
          className="gap-2 rounded-full"
        >
          <Download className="size-4" aria-hidden="true" />
          <span>Export CSV</span>
        </Button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="grid gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs lg:grid-cols-12 lg:items-end">
        <div className="space-y-1.5 lg:col-span-4">
          <Label htmlFor="orders-search">Search</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="orders-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Order #, customer name, or phone..."
              className="pr-9 pl-9"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery("");
                  setPage(1);
                }}
                className="absolute top-1/2 right-2 -translate-y-1/2"
              >
                <X className="size-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-1.5 lg:col-span-3">
          <Label htmlFor="orders-status">Status</Label>
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              if (val === "ALL" || ORDER_STATUSES.includes(val as OrderStatus)) {
                setStatusFilter(val as "ALL" | OrderStatus);
                setPage(1);
              }
            }}
          >
            <SelectTrigger id="orders-status" className="w-full bg-background">
              <SelectValue>
                {statusFilter === "ALL" ? "All Statuses" : statusFilter}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              {ORDER_STATUSES.map((st) => (
                <SelectItem key={st} value={st}>
                  {st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="orders-from">From Date</Label>
          <Input
            id="orders-from"
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="orders-to">To Date</Label>
          <Input
            id="orders-to"
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="flex items-center justify-end gap-2 lg:col-span-1">
          {isLoading && (
            <Loader2
              className="size-4 animate-spin text-muted-foreground"
              aria-label="Loading orders"
            />
          )}
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              aria-label="Reset filters"
              className="gap-1"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span className="lg:sr-only">Reset</span>
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-12 text-center text-sm text-muted-foreground"
                >
                  {hasActiveFilters
                    ? "No orders match the current filters."
                    : "No customer orders placed yet."}
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono font-semibold text-foreground">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="hover:text-primary hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                  </TableCell>

                  <TableCell>
                    <div className="space-y-0.5">
                      <p className="font-medium text-foreground">
                        {order.customer.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.customer.city}
                      </p>
                    </div>
                  </TableCell>

                  <TableCell className="font-mono text-sm">
                    {order.customer.phone}
                  </TableCell>

                  <TableCell className="font-heading font-semibold text-foreground">
                    {formatPrice(order.totalAmount)}
                  </TableCell>

                  <TableCell>
                    <OrderStatusBadge status={order.status} />
                  </TableCell>

                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(order.createdAt)}
                  </TableCell>

                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      render={<Link href={`/admin/orders/${order.id}`} />}
                      className="gap-1.5"
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      <span>Details</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted-foreground">
          Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
          {pagination.total === 1 ? "order" : "orders"})
        </p>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pagination.page <= 1 || isLoading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="gap-1"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span>Previous</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pagination.page >= pagination.totalPages || isLoading}
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            className="gap-1"
          >
            <span>Next</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
