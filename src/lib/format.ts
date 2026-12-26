import { getPublicEnv } from "@/lib/public-env";

/**
 * Rounds a monetary amount to 2 decimal places safely in integer minor units.
 */
export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Formats a numeric price amount using configured storefront currency & locale.
 */
export function formatPrice(amount: number): string {
  const { NEXT_PUBLIC_CURRENCY_CODE, NEXT_PUBLIC_CURRENCY_LOCALE } = getPublicEnv();
  return new Intl.NumberFormat(NEXT_PUBLIC_CURRENCY_LOCALE, {
    style: "currency",
    currency: NEXT_PUBLIC_CURRENCY_CODE,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Converts a display name into a URL-safe lowercase slug.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
