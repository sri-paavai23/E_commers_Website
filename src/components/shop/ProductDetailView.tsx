"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Check, ImageOff, Minus, Plus, ShieldCheck, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatPrice } from "@/lib/format";
import { useCartStore } from "@/store/cart-store";
import type { CategoryDTO, ProductDTO } from "@/types/store";

interface ProductDetailViewProps {
  product: ProductDTO;
  category: CategoryDTO;
}

const MAX_QUANTITY = 50;

export function ProductDetailView({ product, category }: ProductDetailViewProps) {
  const addItem = useCartStore((state) => state.addItem);
  const setCartOpen = useCartStore((state) => state.setOpen);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const images = product.images;
  const activeImage = images[selectedImageIndex] ?? images[0] ?? null;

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
        imageUrl: images[0]?.url ?? "",
      },
      quantity
    );

    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);

    toast.success(`Added ${quantity} × ${product.name} to your cart`, {
      action: {
        label: "View Cart",
        onClick: () => setCartOpen(true),
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
      <div className="space-y-4 lg:col-span-6">
        <motion.div
          key={activeImage?.url ?? "fallback"}
          initial={{ opacity: 0.7 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border/80 bg-muted shadow-xs"
        >
          {activeImage ? (
            <Image
              src={activeImage.url}
              alt={`${product.name} image ${selectedImageIndex + 1}`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ImageOff className="size-12 text-muted-foreground" aria-hidden="true" />
            </div>
          )}

          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            {hasOffer && discountPercent > 0 && (
              <Badge className="bg-primary text-primary-foreground shadow-xs">
                Save {discountPercent}%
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
        </motion.div>

        {images.length > 1 && (
          <div
            role="list"
            aria-label="Product image thumbnails"
            className="grid grid-cols-4 gap-3 sm:grid-cols-5"
          >
            {images.map((image, index) => {
              const isSelected = index === selectedImageIndex;
              return (
                <button
                  key={`${image.url}-${index}`}
                  type="button"
                  onClick={() => setSelectedImageIndex(index)}
                  aria-label={`View image ${index + 1} of ${product.name}`}
                  aria-pressed={isSelected}
                  className={`relative aspect-square overflow-hidden rounded-xl border bg-muted transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                    isSelected
                      ? "border-primary ring-2 ring-primary/40"
                      : "border-border/70 opacity-75 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={image.url}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-col justify-between gap-6 lg:col-span-6">
        <div className="space-y-5">
          <div className="space-y-2">
            <Link
              href={`/category/${category.slug}`}
              className="inline-flex items-center rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {category.name}
            </Link>

            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {product.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-heading text-3xl font-bold text-foreground">
              {formatPrice(effectivePrice)}
            </span>
            {hasOffer && (
              <>
                <span className="text-lg text-muted-foreground line-through">
                  {formatPrice(product.price)}
                </span>
                <Badge variant="secondary" className="text-primary">
                  Save {formatPrice(product.price - effectivePrice)}
                </Badge>
              </>
            )}
          </div>

          <Separator />

          <div className="space-y-2">
            <h2 className="font-heading text-sm font-semibold tracking-wide text-foreground uppercase">
              Description
            </h2>
            <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground sm:text-base">
              {product.description}
            </p>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-sm font-medium text-foreground">Quantity</span>
            <div className="flex items-center rounded-xl border border-border bg-background">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={!product.inStock || quantity <= 1}
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus className="size-4" aria-hidden="true" />
              </Button>
              <span
                aria-live="polite"
                className="min-w-10 text-center font-mono text-sm font-semibold"
              >
                {quantity}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={!product.inStock || quantity >= MAX_QUANTITY}
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
              >
                <Plus className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              size="lg"
              disabled={!product.inStock}
              onClick={handleAddToCart}
              className="h-11 flex-1 gap-2 rounded-full text-sm font-semibold"
            >
              {justAdded ? (
                <>
                  <Check className="size-4" aria-hidden="true" />
                  <span>Added to Cart</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="size-4" aria-hidden="true" />
                  <span>{product.inStock ? "Add to Cart" : "Out of Stock"}</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              size="lg"
              variant="outline"
              render={<Link href="/cart" />}
              className="h-11 rounded-full px-6"
            >
              View Cart
            </Button>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              No customer account required. Server-verified pricing on checkout.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
