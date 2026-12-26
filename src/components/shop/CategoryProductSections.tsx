import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import type { CategoryWithProductsDTO } from "@/types/store";

interface CategoryProductSectionsProps {
  categories: CategoryWithProductsDTO[];
}

export function CategoryProductSections({ categories }: CategoryProductSectionsProps) {
  const nonEmptyCategories = categories.filter((c) => c.products.length > 0);
  if (nonEmptyCategories.length === 0) {
    return null;
  }

  return (
    <section id="catalog" className="space-y-14">
      {nonEmptyCategories.map((category) => (
        <div key={category.id} className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/70 pb-3">
            <div className="space-y-1">
              <h2 className="font-heading text-2xl font-semibold text-foreground">
                {category.name}
              </h2>
              {category.description && (
                <p className="text-sm text-muted-foreground">{category.description}</p>
              )}
            </div>

            <Button
              variant="ghost"
              size="sm"
              render={<Link href={`/category/${category.slug}`} />}
              className="gap-1.5 text-primary hover:text-primary"
            >
              <span>View all ({category.products.length})</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {category.products.slice(0, 4).map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
