import Image from "next/image";
import Link from "next/link";
import { ImagePlaceholder } from "@/components/ImagePlaceholder";
import { ProductCard } from "@/components/ProductCard";
import { getActiveCategories, getActiveProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, recentProducts] = await Promise.all([
    getActiveCategories(),
    getActiveProducts(8),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-6 sm:px-6 sm:py-10">
      <section aria-labelledby="categories-heading" className="space-y-4">
        <h1
          id="categories-heading"
          className="font-heading text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl"
        >
          Categories
        </h1>

        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center shadow-2xs">
            <p className="text-sm font-medium text-zinc-600">No categories yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="group overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-600/40 hover:shadow-md active:scale-[0.98]"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-zinc-100">
                  {category.image_url ? (
                    <Image
                      src={category.image_url}
                      alt={category.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <ImagePlaceholder />
                  )}
                </div>
                <div className="p-3 sm:p-3.5">
                  <h2 className="line-clamp-1 font-heading text-sm font-semibold text-zinc-900 transition-colors group-hover:text-emerald-700 sm:text-base">
                    {category.name}
                  </h2>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="recent-heading" className="space-y-4">
        <h2
          id="recent-heading"
          className="font-heading text-lg font-bold tracking-tight text-zinc-900 sm:text-xl"
        >
          Recently added
        </h2>

        {recentProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center shadow-2xs">
            <p className="text-sm font-medium text-zinc-600">No products added yet</p>
          </div>
        ) : (
          <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
            {recentProducts.map((product) => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
