"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  imageUrl: string;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  isReady: boolean;
  itemCount: number;
  totalAmount: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "amazing_store_cart";
const MAX_QTY = 50;
const EMPTY_ITEMS: CartItem[] = [];

const CartContext = createContext<CartContextValue | null>(null);
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_ITEMS;

function parseCartJson(raw: string | null): CartItem[] {
  if (!raw) {
    return EMPTY_ITEMS;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return EMPTY_ITEMS;
    }
    return parsed.filter(
      (entry): entry is CartItem =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as CartItem).productId === "string" &&
        typeof (entry as CartItem).name === "string" &&
        typeof (entry as CartItem).price === "number" &&
        typeof (entry as CartItem).quantity === "number" &&
        (entry as CartItem).quantity >= 1
    );
  } catch {
    return EMPTY_ITEMS;
  }
}

function subscribeCart(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getCartSnapshot(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedItems;
    }
    cachedRaw = raw;
    cachedItems = parseCartJson(raw);
    return cachedItems;
  } catch {
    return EMPTY_ITEMS;
  }
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_ITEMS;
}

function writeCart(nextItems: CartItem[]): void {
  const raw = JSON.stringify(nextItems);
  cachedRaw = raw;
  cachedItems = nextItems;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Ignore storage write failures in private browsing
  }
  for (const listener of listeners) {
    listener();
  }
}

const subscribeNoop = () => () => {};

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getServerCartSnapshot
  );
  const isReady = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const addItem = useCallback((newItem: Omit<CartItem, "quantity">, quantity = 1) => {
    const safeQty = Math.max(1, Math.min(quantity, MAX_QTY));
    const current = getCartSnapshot();
    const existing = current.find((item) => item.productId === newItem.productId);
    const next = existing
      ? current.map((item) =>
          item.productId === newItem.productId
            ? { ...item, quantity: Math.min(item.quantity + safeQty, MAX_QTY) }
            : item
        )
      : [...current, { ...newItem, quantity: safeQty }];
    writeCart(next);
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    const current = getCartSnapshot();
    const next =
      quantity <= 0
        ? current.filter((item) => item.productId !== productId)
        : current.map((item) =>
            item.productId === productId
              ? { ...item, quantity: Math.min(quantity, MAX_QTY) }
              : item
          );
    writeCart(next);
  }, []);

  const removeItem = useCallback((productId: string) => {
    const next = getCartSnapshot().filter((item) => item.productId !== productId);
    writeCart(next);
  }, []);

  const clearCart = useCallback(() => {
    writeCart(EMPTY_ITEMS);
  }, []);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isReady,
        itemCount,
        totalAmount,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
