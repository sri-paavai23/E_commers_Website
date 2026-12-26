import { z } from "zod";
import { escapeRegex } from "@/lib/sanitize";
import { ORDER_STATUSES } from "@/types/store";

const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const adminOrdersQuerySchema = z.object({
  status: z.enum(["ALL", ...ORDER_STATUSES]).default("ALL"),
  q: z.string().trim().max(100).optional().default(""),
  from: z
    .union([z.literal(""), dateStringSchema])
    .optional()
    .default(""),
  to: z
    .union([z.literal(""), dateStringSchema])
    .optional()
    .default(""),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type AdminOrdersQuery = z.infer<typeof adminOrdersQuerySchema>;

export function buildOrdersFilterQuery(
  query: Pick<AdminOrdersQuery, "status" | "q" | "from" | "to">
): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  if (query.status !== "ALL") {
    filter.status = query.status;
  }

  if (query.q) {
    const escaped = escapeRegex(query.q);
    filter.$or = [
      { orderNumber: { $regex: escaped, $options: "i" } },
      { "customer.name": { $regex: escaped, $options: "i" } },
      { "customer.phone": { $regex: escaped, $options: "i" } },
    ];
  }

  if (query.from || query.to) {
    const createdAt: Record<string, Date> = {};
    if (query.from) {
      createdAt.$gte = new Date(`${query.from}T00:00:00.000Z`);
    }
    if (query.to) {
      createdAt.$lte = new Date(`${query.to}T23:59:59.999Z`);
    }
    filter.createdAt = createdAt;
  }

  return filter;
}
