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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="space-y-2 border-b border-zinc-200 pb-6">
        <Link href="/" className="text-sm text-emerald-700 hover:underline">
          &larr; Back to shop
        </Link>
        <h1 className="font-heading text-3xl font-bold text-zinc-900">
          {data.category.name}
        </h1>
        {data.category.description ? (
          <p className="max-w-2xl text-sm text-zinc-600">{data.category.description}</p>
        ) : null}
      </div>

      {data.products.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
          No products in this category yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
