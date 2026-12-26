import { ProductCard } from "@/components/shop/ProductCard";
import type { ProductDTO } from "@/types/store";

interface FeaturedProductsStripProps {
  products: ProductDTO[];
}

export function FeaturedProductsStrip({ products }: FeaturedProductsStripProps) {
  if (products.length === 0) {
    return null;
  }

  return (
    <section id="featured" className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
            Featured Picks
          </h2>
          <p className="text-sm text-muted-foreground">
            Popular offers and newest arrivals across the shop.
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product, index) => (
          <ProductCard key={product.id} product={product} index={index} />
        ))}
      </div>
    </section>
  );
}
