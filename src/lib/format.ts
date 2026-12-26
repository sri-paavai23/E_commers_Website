import { getPublicConfig } from "@/lib/env";

export function formatPrice(amount: number): string {
  const { currencyCode, currencyLocale } = getPublicConfig();
  return new Intl.NumberFormat(currencyLocale, {
    style: "currency",
    currency: currencyCode,
  }).format(amount);
}

export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
