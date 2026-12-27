import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { getCategoryWithProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getCategoryWithProducts(slug);

  if (!data) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-7 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200/80 pb-5">
        <div className="space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-emerald-900 shadow-2xs transition-colors hover:border-emerald-800/40 hover:bg-stone-50"
          >
            &larr; All Categories
          </Link>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            {data.category.name}
          </h1>
          {data.category.description ? (
            <p className="max-w-2xl text-sm leading-relaxed text-stone-600">
              {data.category.description}
            </p>
          ) : null}
        </div>

        <span className="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-600 shadow-2xs">
          {data.products.length} {data.products.length === 1 ? "item" : "items"}
        </span>
      </div>

      {data.products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center shadow-2xs">
          <p className="text-sm font-medium text-stone-600">
            No products in this category
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {data.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
