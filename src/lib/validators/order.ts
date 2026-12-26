import { z } from "zod";
import { ORDER_STATUSES } from "@/types/store";
import { moneyAmountSchema, objectIdSchema } from "@/lib/validators/common";

export const orderCustomerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long"),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Phone number must be exactly 10 digits"),
  email: z
    .union([z.literal(""), z.string().trim().email("Please enter a valid email")])
    .optional()
    .default(""),
  address: z
    .string()
    .trim()
    .min(5, "Delivery address must be at least 5 characters")
    .max(250, "Address is too long"),
  city: z.string().trim().min(2, "City is required").max(80, "City name is too long"),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Pincode must be exactly 6 digits"),
});

/**
 * Shared client & server checkout form schema (customer details + optional note + honeypot).
 */
export const checkoutFormSchema = z.object({
  customer: orderCustomerSchema,
  note: z
    .string()
    .trim()
    .max(500, "Order note must be at most 500 characters")
    .optional()
    .default(""),
  honeypot: z.string().max(120).optional().default(""),
});

export const orderItemInputSchema = z
  .object({
    product: objectIdSchema,
    quantity: z
      .number()
      .int("Quantity must be a whole number")
      .min(1, "Quantity must be at least 1")
      .max(50, "Maximum quantity per item is 50"),
  })
  .strict();

export const orderSnapshotItemSchema = z.object({
  product: objectIdSchema,
  name: z.string().trim().min(1),
  price: moneyAmountSchema,
  quantity: z.number().int().min(1),
});

export const orderSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .regex(/^ORD-\d{4,}$/, "Order number must match ORD-0001 format"),
  customer: orderCustomerSchema,
  note: z
    .string()
    .trim()
    .max(500, "Order note must be at most 500 characters")
    .optional()
    .default(""),
  items: z
    .array(orderSnapshotItemSchema)
    .min(1, "Order must contain at least one item"),
  totalAmount: moneyAmountSchema,
  status: z.enum(ORDER_STATUSES).default("NEW"),
});

/**
 * Customer checkout payload: accepts only customer details, optional note,
 * honeypot, idempotency token, and product IDs + quantities.
 * Prices and totalAmount are always recomputed server-side.
 */
export const createOrderSchema = checkoutFormSchema.extend({
  idempotencyKey: z
    .string()
    .trim()
    .min(16, "Invalid submission token")
    .max(128, "Invalid submission token"),
  items: z
    .array(orderItemInputSchema)
    .min(1, "Your cart is empty")
    .max(50, "Too many distinct items in a single order"),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const updateOrderAdminSchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    adminNotes: z
      .string()
      .trim()
      .max(2000, "Admin notes must be at most 2000 characters")
      .optional(),
  })
  .refine((data) => data.status !== undefined || data.adminNotes !== undefined, {
    message: "At least status or adminNotes must be provided",
  });

export type OrderCustomerInput = z.infer<typeof orderCustomerSchema>;
export type CheckoutFormFieldValues = z.input<typeof checkoutFormSchema>;
export type CheckoutFormInput = z.infer<typeof checkoutFormSchema>;
export type OrderItemInput = z.infer<typeof orderItemInputSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type UpdateOrderAdminInput = z.infer<typeof updateOrderAdminSchema>;
