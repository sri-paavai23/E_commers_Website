export interface PublicConfig {
  siteUrl: string;
  shopName: string;
  currencyCode: string;
  currencyLocale: string;
}

export function getPublicConfig(): PublicConfig {
  return {
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000",
    shopName: process.env.NEXT_PUBLIC_SHOP_NAME?.trim() || "Amazing Store",
    currencyCode: (
      process.env.NEXT_PUBLIC_CURRENCY_CODE?.trim() || "USD"
    ).toUpperCase(),
    currencyLocale: process.env.NEXT_PUBLIC_CURRENCY_LOCALE?.trim() || "en-US",
  };
}

export function getSupabasePublicEnv(): {
  url: string;
  publishableKey: string;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local"
    );
  }

  return { url, publishableKey };
}
