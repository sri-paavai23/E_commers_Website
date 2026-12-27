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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <div className="space-y-2 border-b border-zinc-200 pb-5">
        <Link
          href="/"
          className="inline-block text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-800 hover:underline"
        >
          &larr; Back to categories
        </Link>
        <h1 className="font-heading text-2xl font-bold text-zinc-900 sm:text-3xl">
          {data.category.name}
        </h1>
        {data.category.description ? (
          <p className="max-w-2xl text-sm text-zinc-600">{data.category.description}</p>
        ) : null}
      </div>

      {data.products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center shadow-2xs">
          <p className="text-sm font-medium text-zinc-600">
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
