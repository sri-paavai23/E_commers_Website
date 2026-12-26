import { z } from "zod";
import { ConfigurationError } from "@/lib/errors";

const emptyToUndefined = (val: unknown): unknown => {
  if (typeof val === "string" && val.trim() === "") {
    return undefined;
  }
  return val;
};

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .url("NEXT_PUBLIC_SITE_URL must be a valid URL")
      .default("http://localhost:3000")
  ),
  NEXT_PUBLIC_SHOP_NAME: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).default("Amazing Store")
  ),
  NEXT_PUBLIC_CURRENCY_CODE: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .length(3, "NEXT_PUBLIC_CURRENCY_CODE must be a 3-letter ISO currency code")
      .transform((val) => val.toUpperCase())
      .default("USD")
  ),
  NEXT_PUBLIC_CURRENCY_LOCALE: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(2).default("en-US")
  ),
  NEXT_PUBLIC_WHATSAPP_NUMBER: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .regex(/^\d{10,15}$/, "NEXT_PUBLIC_WHATSAPP_NUMBER must contain 10-15 digits")
      .optional()
  ),
  NEXT_PUBLIC_SENTRY_DSN: z.preprocess(
    emptyToUndefined,
    z.string().trim().url("NEXT_PUBLIC_SENTRY_DSN must be a valid URL").optional()
  ),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * Validates and returns public `NEXT_PUBLIC_*` environment variables.
 * Safe for both Client and Server bundles; never touches server secrets.
 */
export function getPublicEnv(): PublicEnv {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SHOP_NAME: process.env.NEXT_PUBLIC_SHOP_NAME,
    NEXT_PUBLIC_CURRENCY_CODE: process.env.NEXT_PUBLIC_CURRENCY_CODE,
    NEXT_PUBLIC_CURRENCY_LOCALE: process.env.NEXT_PUBLIC_CURRENCY_LOCALE,
    NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `  - ${i.path.join(".") || "env"}: ${i.message}`)
      .join("\n");
    throw new ConfigurationError(`Invalid public environment variables:\n${details}`);
  }

  return parsed.data;
}
