import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/types/store";

const STATUS_VARIANTS: Record<OrderStatus, { label: string; className: string }> = {
  NEW: {
    label: "NEW",
    className: "border-blue-500/30 bg-blue-500/15 text-blue-700 dark:text-blue-300",
  },
  CONTACTED: {
    label: "CONTACTED",
    className: "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  CONFIRMED: {
    label: "CONFIRMED",
    className:
      "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  DELIVERED: {
    label: "DELIVERED",
    className: "border-primary/30 bg-primary/15 text-primary",
  },
  CANCELLED: {
    label: "CANCELLED",
    className: "border-destructive/30 bg-destructive/15 text-destructive",
  },
};

interface OrderStatusBadgeProps {
  status: OrderStatus;
}

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  const config = STATUS_VARIANTS[status];
  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  );
}
