"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, PackageSearch, Search, X } from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ProductDTO } from "@/types/store";

type SortOption = "newest" | "price-asc" | "price-desc";

const PAGE_SIZE = 8;

const SORT_LABELS: Record<SortOption, string> = {
  newest: "Newest",
  "price-asc": "Price: Low to High",
  "price-desc": "Price: High to Low",
};

function getEffectivePrice(product: ProductDTO): number {
  return product.offerPrice !== null && product.offerPrice < product.price
    ? product.offerPrice
    : product.price;
}

interface CategoryCatalogViewProps {
  categoryName: string;
  products: ProductDTO[];
}

export function CategoryCatalogView({
  categoryName,
  products,
}: CategoryCatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredAndSorted = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = query
      ? products.filter(
          (item) =>
            item.name.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query)
        )
      : products;

    const copy = [...filtered];
    copy.sort((a, b) => {
      if (sortBy === "price-asc") {
        return getEffectivePrice(a) - getEffectivePrice(b);
      }
      if (sortBy === "price-desc") {
        return getEffectivePrice(b) - getEffectivePrice(a);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return copy;
  }, [products, searchQuery, sortBy]);

  const visibleProducts = filteredAndSorted.slice(0, visibleCount);
  const hasMore = visibleProducts.length < filteredAndSorted.length;

  function handleSearchChange(value: string): void {
    setSearchQuery(value);
    setVisibleCount(PAGE_SIZE);
  }

  function handleSortChange(value: string | null): void {
    if (value === "newest" || value === "price-asc" || value === "price-desc") {
      setSortBy(value);
      setVisibleCount(PAGE_SIZE);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor="category-search" className="sr-only">
            Search products in {categoryName}
          </label>
          <Input
            id="category-search"
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={`Search in ${categoryName}...`}
            className="pr-9 pl-9"
          />
          {searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Clear search"
              onClick={() => handleSearchChange("")}
              className="absolute top-1/2 right-2 -translate-y-1/2"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs text-muted-foreground">
            {filteredAndSorted.length}{" "}
            {filteredAndSorted.length === 1 ? "product" : "products"}
          </span>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="size-4 text-muted-foreground" aria-hidden="true" />
            <Select value={sortBy} onValueChange={handleSortChange}>
              <SelectTrigger aria-label="Sort products" className="w-44 bg-background">
                <SelectValue>{SORT_LABELS[sortBy]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">{SORT_LABELS.newest}</SelectItem>
                <SelectItem value="price-asc">{SORT_LABELS["price-asc"]}</SelectItem>
                <SelectItem value="price-desc">{SORT_LABELS["price-desc"]}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
          <PackageSearch
            className="mb-3 size-10 text-muted-foreground"
            aria-hidden="true"
          />
          <h2 className="font-heading text-lg font-semibold text-foreground">
            {searchQuery
              ? "No matching products found"
              : "No products in this category yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {searchQuery
              ? `No items matched "${searchQuery}". Try another keyword or reset your search.`
              : "New products added by the shop administrator will appear here."}
          </p>
          {searchQuery && (
            <Button
              type="button"
              variant="outline"
              onClick={() => handleSearchChange("")}
              className="mt-4 rounded-full"
            >
              Clear Search
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>

          {hasMore && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="rounded-full px-8"
              >
                Load More ({filteredAndSorted.length - visibleProducts.length}{" "}
                remaining)
              </Button>
              <p className="text-xs text-muted-foreground">
                Showing {visibleProducts.length} of {filteredAndSorted.length} products
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
