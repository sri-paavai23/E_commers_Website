import { describe, expect, it } from "vitest";
import { roundCurrency, slugify } from "@/lib/format";
import {
  calculateCartItemCount,
  calculateCartTotal,
  getCartItemUnitPrice,
  type CartItem,
} from "@/store/cart-store";

describe("Order & cart total calculation", () => {
  it("uses offerPrice when strictly lower than regular price", () => {
    expect(getCartItemUnitPrice({ price: 100, offerPrice: 79 })).toBe(79);
    expect(getCartItemUnitPrice({ price: 100, offerPrice: null })).toBe(100);
    expect(getCartItemUnitPrice({ price: 100, offerPrice: 120 })).toBe(100);
  });

  it("computes item count and exact floating-point-safe total", () => {
    const items: CartItem[] = [
      {
        productId: "p1",
        slug: "item-1",
        name: "Item 1",
        price: 19.99,
        offerPrice: null,
        imageUrl: "",
        quantity: 3,
      },
      {
        productId: "p2",
        slug: "item-2",
        name: "Item 2",
        price: 49.5,
        offerPrice: 39.95,
        imageUrl: "",
        quantity: 2,
      },
    ];

    expect(calculateCartItemCount(items)).toBe(5);
    // 19.99 * 3 = 59.97; 39.95 * 2 = 79.90; sum = 139.87
    expect(calculateCartTotal(items)).toBe(139.87);
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
  });

  it("formats slugs cleanly from display names", () => {
    expect(slugify("  Desk & Workspace 2026! ")).toBe("desk-workspace-2026");
    expect(slugify("---Hello   World---")).toBe("hello-world");
  });
});
