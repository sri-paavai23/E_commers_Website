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
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-7 sm:px-6 sm:py-11">
      <section aria-labelledby="categories-heading" className="space-y-5">
        <div className="flex items-end justify-between gap-4 border-b border-stone-200/80 pb-3.5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-emerald-800 uppercase">
              Browse Collection
            </p>
            <h1
              id="categories-heading"
              className="mt-0.5 font-heading text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl"
            >
              Categories
            </h1>
          </div>
          {categories.length > 0 ? (
            <span className="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-600 shadow-2xs">
              {categories.length} {categories.length === 1 ? "category" : "categories"}
            </span>
          ) : null}
        </div>

        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center shadow-2xs">
            <p className="text-sm font-medium text-stone-600">No categories yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="group overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_2px_10px_-3px_rgba(24,24,27,0.06)] transition-all duration-200 hover:-translate-y-1 hover:border-emerald-800/35 hover:shadow-[0_14px_28px_-10px_rgba(6,78,59,0.18)] active:scale-[0.98]"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-stone-100">
                  {category.image_url ? (
                    <Image
                      src={category.image_url}
                      alt={category.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                      className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <ImagePlaceholder />
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 p-3 sm:p-3.5">
                  <h2 className="line-clamp-1 font-heading text-sm font-semibold text-zinc-900 transition-colors group-hover:text-emerald-900 sm:text-[15px]">
                    {category.name}
                  </h2>
                  <span
                    aria-hidden="true"
                    className="text-xs text-stone-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-emerald-800"
                  >
                    &rarr;
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section
        aria-labelledby="recent-heading"
        className="space-y-4 border-t border-stone-200/80 pt-10"
      >
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-emerald-800 uppercase">
              Fresh Arrivals
            </p>
            <h2
              id="recent-heading"
              className="mt-0.5 font-heading text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl"
            >
              Recently added
            </h2>
          </div>
          {recentProducts.length > 0 ? (
            <span className="text-xs font-medium text-stone-400 sm:hidden">
              Swipe &rarr;
            </span>
          ) : null}
        </div>

        {recentProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center shadow-2xs">
            <p className="text-sm font-medium text-stone-600">No products added yet</p>
          </div>
        ) : (
          <div className="subtle-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
            {recentProducts.map((product) => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
