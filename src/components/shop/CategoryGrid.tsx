"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, FolderOpen } from "lucide-react";
import type { CategorySummaryDTO } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";

interface CategoryGridProps {
  categories: CategorySummaryDTO[];
}

export function CategoryGrid({ categories }: CategoryGridProps) {
  if (categories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-14 text-center">
        <FolderOpen className="mb-3 size-9 text-muted-foreground" aria-hidden="true" />
        <p className="font-heading text-base font-medium text-foreground">
          No categories published yet
        </p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Check back soon or run the database seed script to populate sample categories
          and products.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {categories.map((category, index) => (
        <motion.div
          key={category.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: Math.min(index * 0.06, 0.3) }}
          whileHover={{ y: -4 }}
          className="group"
        >
          <Link
            href={`/category/${category.slug}`}
            className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs transition-shadow hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
              {category.imageUrl ? (
                <Image
                  src={category.imageUrl}
                  alt={category.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent to-muted">
                  <FolderOpen
                    className="size-10 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-70 transition-opacity group-hover:opacity-85" />
              <Badge
                variant="secondary"
                className="absolute bottom-3 left-3 bg-background/90 text-foreground backdrop-blur-xs"
              >
                {category.productCount} {category.productCount === 1 ? "item" : "items"}
              </Badge>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-2 p-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                    {category.name}
                  </h3>
                  <ArrowUpRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
                {category.description && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {category.description}
                  </p>
                )}
              </div>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
