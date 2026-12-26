"use client";

import { useState } from "react";
import { AddToCartButton } from "@/components/AddToCartButton";

interface ProductPurchaseBoxProps {
  product: {
    id: string;
    slug: string;
    name: string;
    price: number;
    imageUrl: string;
    inStock: boolean;
  };
}

export function ProductPurchaseBox({ product }: ProductPurchaseBoxProps) {
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="inline-flex items-center rounded-lg border border-zinc-300 bg-white">
        <button
          type="button"
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          disabled={!product.inStock || quantity <= 1}
          aria-label="Decrease quantity"
          className="px-3 py-2 text-sm font-medium text-zinc-700 disabled:opacity-40"
        >
          -
        </button>
        <span className="min-w-8 text-center text-sm font-semibold">{quantity}</span>
        <button
          type="button"
          onClick={() => setQuantity((q) => Math.min(50, q + 1))}
          disabled={!product.inStock || quantity >= 50}
          aria-label="Increase quantity"
          className="px-3 py-2 text-sm font-medium text-zinc-700 disabled:opacity-40"
        >
          +
        </button>
      </div>

      <AddToCartButton
        product={product}
        quantity={quantity}
        className="flex-1 sm:flex-none sm:px-6"
      />
    </div>
  );
}
