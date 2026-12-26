"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Check, Eye, ImageOff, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatPrice } from "@/lib/format";
import { useCartStore } from "@/store/cart-store";
import type { ProductDTO } from "@/types/store";

interface ProductCardProps {
  product: ProductDTO;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem);
  const setCartOpen = useCartStore((state) => state.setOpen);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const primaryImage = product.images[0]?.url ?? "";
  const hasOffer = product.offerPrice !== null && product.offerPrice < product.price;
  const effectivePrice = hasOffer
    ? (product.offerPrice ?? product.price)
    : product.price;
  const discountPercent = hasOffer
    ? Math.round(((product.price - effectivePrice) / product.price) * 100)
    : 0;

  function handleAddToCart(): void {
    if (!product.inStock) {
      return;
    }

    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        offerPrice: product.offerPrice,
        imageUrl: primaryImage,
      },
      1
    );

    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1200);

    toast.success(`${product.name} added to cart`, {
      action: {
        label: "View Cart",
        onClick: () => setCartOpen(true),
      },
    });
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.04, 0.28) }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs transition-all hover:border-primary/35 hover:shadow-md"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-muted">
        <Link
          href={`/product/${product.slug}`}
          aria-label={`View details for ${product.name}`}
          className="block h-full w-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {primaryImage ? (
            <Image
              src={primaryImage}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted">
              <ImageOff className="size-10 text-muted-foreground" aria-hidden="true" />
            </div>
          )}
        </Link>

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {hasOffer && discountPercent > 0 && (
            <Badge className="bg-primary text-primary-foreground shadow-xs">
              -{discountPercent}%
            </Badge>
          )}
          <Badge
            variant={product.inStock ? "secondary" : "destructive"}
            className={
              product.inStock
                ? "bg-background/90 text-foreground backdrop-blur-xs"
                : undefined
            }
          >
            {product.inStock ? "In Stock" : "Out of Stock"}
          </Badge>
        </div>

        <Dialog>
          <DialogTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="secondary"
                aria-label={`Quick view ${product.name}`}
                className="absolute right-3 bottom-3 rounded-full bg-background/90 opacity-100 shadow-sm backdrop-blur-xs transition-opacity focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              />
            }
          >
            <Eye className="size-4" aria-hidden="true" />
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-heading text-xl">{product.name}</DialogTitle>
              <DialogDescription className="sr-only">
                Product details and pricing for {product.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted">
                {primaryImage ? (
                  <Image
                    src={primaryImage}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 90vw, 480px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <ImageOff
                      className="size-10 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-heading text-2xl font-bold text-foreground">
                    {formatPrice(effectivePrice)}
                  </span>
                  {hasOffer && (
                    <span className="text-sm text-muted-foreground line-through">
                      {formatPrice(product.price)}
                    </span>
                  )}
                </div>
                <Badge variant={product.inStock ? "secondary" : "destructive"}>
                  {product.inStock ? "In Stock" : "Out of Stock"}
                </Badge>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>

              <Button
                type="button"
                size="lg"
                disabled={!product.inStock}
                onClick={handleAddToCart}
                className="w-full gap-2"
              >
                <ShoppingBag className="size-4" aria-hidden="true" />
                <span>
                  {product.inStock ? "Add to Cart" : "Currently Out of Stock"}
                </span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-4">
        <div className="space-y-1.5">
          <h3 className="line-clamp-1 font-heading text-base font-semibold text-foreground">
            <Link
              href={`/product/${product.slug}`}
              className="rounded-sm transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {product.name}
            </Link>
          </h3>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {product.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-base font-bold text-foreground">
              {formatPrice(effectivePrice)}
            </span>
            {hasOffer && (
              <span className="text-xs text-muted-foreground line-through">
                {formatPrice(product.price)}
              </span>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            disabled={!product.inStock}
            onClick={handleAddToCart}
            aria-label={
              product.inStock
                ? `Add ${product.name} to cart`
                : `${product.name} is out of stock`
            }
            className="gap-1.5 rounded-full px-3.5"
          >
            {addedFeedback ? (
              <>
                <Check className="size-3.5" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="size-3.5" aria-hidden="true" />
                <span>{product.inStock ? "Add" : "Sold Out"}</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </motion.article>
  );
}
