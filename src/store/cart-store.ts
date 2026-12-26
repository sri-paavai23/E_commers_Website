"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { roundCurrency } from "@/lib/format";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  offerPrice: number | null;
  imageUrl: string;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getItemCount: () => number;
  getTotal: () => number;
}

const MAX_ITEM_QUANTITY = 50;

/**
 * Safe localStorage wrapper that swallows storage quota, privacy-mode,
 * or SSR access errors without crashing the UI.
 */
const safeLocalStorage: StateStorage = {
  getItem: (name: string): string | null => {
    if (typeof window === "undefined") {
      return null;
    }
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === "undefined") {
      return;
    }
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore storage quota or private-browsing write failures
    }
  },
  removeItem: (name: string): void => {
    if (typeof window === "undefined") {
      return;
    }
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage removal errors
    }
  },
};

export function getCartItemUnitPrice(
  item: Pick<CartItem, "price" | "offerPrice">
): number {
  return item.offerPrice !== null && item.offerPrice < item.price
    ? item.offerPrice
    : item.price;
}

export function calculateCartItemCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function calculateCartTotal(items: CartItem[]): number {
  return roundCurrency(
    items.reduce((sum, item) => sum + getCartItemUnitPrice(item) * item.quantity, 0)
  );
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      setOpen: (open) => set({ isOpen: open }),
      addItem: (item, quantity = 1) =>
        set((state) => {
          const safeQty = Math.max(1, Math.min(quantity, MAX_ITEM_QUANTITY));
          const existing = state.items.find((i) => i.productId === item.productId);
          if (existing) {
            const nextQty = Math.min(existing.quantity + safeQty, MAX_ITEM_QUANTITY);
            return {
              items: state.items.map((i) =>
                i.productId === item.productId
                  ? { ...i, ...item, quantity: nextQty }
                  : i
              ),
            };
          }
          return {
            items: [...state.items, { ...item, quantity: safeQty }],
          };
        }),
      updateQuantity: (productId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter((i) => i.productId !== productId),
            };
          }
          return {
            items: state.items.map((i) =>
              i.productId === productId
                ? { ...i, quantity: Math.min(quantity, MAX_ITEM_QUANTITY) }
                : i
            ),
          };
        }),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),
      clearCart: () => set({ items: [] }),
      getItemCount: () => calculateCartItemCount(get().items),
      getTotal: () => calculateCartTotal(get().items),
    }),
    {
      name: "amazing-store-cart",
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({ items: state.items }),
    }
  )
);

const emptySubscribe = (): (() => void) => () => {};

/**
 * Returns true once the component has mounted on the client and localStorage state is safe to read
 * without causing SSR hydration mismatches.
 */
export function useCartHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
