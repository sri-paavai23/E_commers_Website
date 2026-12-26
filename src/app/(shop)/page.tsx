import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { getActiveCategories, getActiveProducts } from "@/lib/catalog";
import { getPublicConfig } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { shopName } = getPublicConfig();
  const [categories, products] = await Promise.all([
    getActiveCategories(),
    getActiveProducts(12),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-12">
      <section className="rounded-2xl bg-emerald-950 px-6 py-12 text-white sm:px-10 sm:py-16">
        <div className="max-w-2xl space-y-4">
          <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            {shopName}
          </h1>
          <p className="text-sm leading-relaxed text-emerald-100 sm:text-base">
            Browse curated everyday essentials. Add items to your cart and place an
            order in seconds — no login or online payment needed.
          </p>
          <a
            href="#categories"
            className="inline-block rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-emerald-950 hover:bg-emerald-50"
          >
            Shop Categories
          </a>
        </div>
      </section>

      <section id="categories" className="space-y-4">
        <h2 className="font-heading text-2xl font-bold text-zinc-900">Categories</h2>

        {categories.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
            No categories yet. Add categories from the admin panel.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="group overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs hover:border-emerald-600"
              >
                <div className="relative aspect-4/3 w-full bg-zinc-100">
                  {category.image_url ? (
                    <Image
                      src={category.image_url}
                      alt={category.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-zinc-400">
                      No image
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-heading font-semibold text-zinc-900 group-hover:text-emerald-700">
                    {category.name}
                  </h3>
                  {category.description ? (
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-500">
                      {category.description}
                    </p>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl font-bold text-zinc-900">Products</h2>

        {products.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
            No products available right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
