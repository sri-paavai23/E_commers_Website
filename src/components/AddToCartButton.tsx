"use client";

import { useState } from "react";
import { useCart } from "@/components/CartProvider";

interface AddToCartButtonProps {
  product: {
    id: string;
    slug: string;
    name: string;
    price: number;
    imageUrl: string;
    inStock: boolean;
  };
  quantity?: number;
  className?: string;
}

export function AddToCartButton({
  product,
  quantity = 1,
  className = "",
}: AddToCartButtonProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    if (!product.inStock) {
      return;
    }
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
      },
      quantity
    );
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  };

  return (
    <button
      type="button"
      disabled={!product.inStock}
      onClick={handleAdd}
      className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
        product.inStock
          ? "bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900"
          : "cursor-not-allowed bg-zinc-200 text-zinc-500"
      } ${className}`}
    >
      {!product.inStock ? "Out of Stock" : added ? "Added to Cart" : "Add to Cart"}
    </button>
  );
}
