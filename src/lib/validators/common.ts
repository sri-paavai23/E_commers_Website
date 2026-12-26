import { z } from "zod";

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid identifier format");

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters")
  .max(100, "Slug must be at most 100 characters")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug may only contain lowercase letters, numbers, and hyphens"
  );

export const safeImageUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Image URL must be a relative path or an http(s) URL"
  );

export const productImageSchema = z.object({
  url: safeImageUrlSchema.refine((val) => val.length > 0, "Image URL is required"),
  publicId: z.string().trim().max(250).optional().default(""),
});

export const moneyAmountSchema = z
  .number()
  .finite("Amount must be a valid number")
  .nonnegative("Amount cannot be negative")
  .max(10_000_000, "Amount exceeds maximum allowed value")
  .refine(
    (val) => Math.round(val * 100) === Number((val * 100).toFixed(6)),
    "Amount may have at most 2 decimal places"
  );
