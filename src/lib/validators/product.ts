import { z } from "zod";
import {
  moneyAmountSchema,
  objectIdSchema,
  productImageSchema,
  slugSchema,
} from "@/lib/validators/common";

const productBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters")
    .max(120, "Product name must be at most 120 characters"),
  slug: slugSchema,
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(2000, "Description must be at most 2000 characters"),
  price: moneyAmountSchema,
  offerPrice: moneyAmountSchema.nullable().optional().default(null),
  images: z
    .array(productImageSchema)
    .max(8, "A product can have at most 8 images")
    .default([]),
  inStock: z.boolean().optional().default(true),
  isActive: z.boolean().optional().default(true),
  category: objectIdSchema,
});

export const productSchema = productBaseSchema.refine(
  (data) =>
    data.offerPrice === null ||
    data.offerPrice === undefined ||
    data.offerPrice < data.price,
  {
    message: "Offer price must be less than regular price",
    path: ["offerPrice"],
  }
);

export const createProductSchema = productSchema;

export const updateProductSchema = productBaseSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  })
  .refine(
    (data) => {
      if (
        data.offerPrice === null ||
        data.offerPrice === undefined ||
        data.price === undefined
      ) {
        return true;
      }
      return data.offerPrice < data.price;
    },
    {
      message: "Offer price must be less than regular price",
      path: ["offerPrice"],
    }
  );

export type ProductInput = z.infer<typeof productSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
