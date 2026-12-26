import { describe, expect, it } from "vitest";
import { adminLoginSchema } from "@/lib/validators/auth";
import { createCategorySchema } from "@/lib/validators/category";
import { checkoutFormSchema, createOrderSchema } from "@/lib/validators/order";
import { createProductSchema } from "@/lib/validators/product";

const VALID_OBJECT_ID = "507f1f77bcf86cd799439011";

describe("Zod validators", () => {
  it("validates checkout customer phone (10 digits) and pincode (6 digits)", () => {
    const valid = checkoutFormSchema.safeParse({
      customer: {
        name: "Aarav Sharma",
        phone: "9876543210",
        email: "",
        address: "42 MG Road, Indiranagar",
        city: "Bengaluru",
        pincode: "560038",
      },
      note: "Ring bell twice",
      honeypot: "",
    });
    expect(valid.success).toBe(true);

    const invalidPhone = checkoutFormSchema.safeParse({
      customer: {
        name: "Aarav Sharma",
        phone: "12345",
        email: "invalid-email",
        address: "42 MG Road",
        city: "Bengaluru",
        pincode: "5600",
      },
    });
    expect(invalidPhone.success).toBe(false);
    if (!invalidPhone.success) {
      const paths = invalidPhone.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("customer.phone");
      expect(paths).toContain("customer.email");
      expect(paths).toContain("customer.pincode");
    }
  });

  it("rejects extra client price fields on createOrderSchema items", () => {
    const result = createOrderSchema.safeParse({
      customer: {
        name: "Aarav Sharma",
        phone: "9876543210",
        email: "aarav@example.com",
        address: "42 MG Road",
        city: "Bengaluru",
        pincode: "560038",
      },
      idempotencyKey: "12345678-1234-1234-1234-123456789012",
      items: [{ product: VALID_OBJECT_ID, quantity: 2, price: 1 }],
    });
    expect(result.success).toBe(false);
  });

  it("enforces offerPrice strictly below price in product validator", () => {
    const validProduct = createProductSchema.safeParse({
      name: "Walnut Desk Tray",
      slug: "walnut-desk-tray",
      description: "Solid walnut organizer",
      price: 54,
      offerPrice: 46,
      category: VALID_OBJECT_ID,
    });
    expect(validProduct.success).toBe(true);

    const equalOffer = createProductSchema.safeParse({
      name: "Walnut Desk Tray",
      slug: "walnut-desk-tray",
      description: "Solid walnut organizer",
      price: 54,
      offerPrice: 54,
      category: VALID_OBJECT_ID,
    });
    expect(equalOffer.success).toBe(false);
  });

  it("validates category slug format and admin login credentials", () => {
    expect(
      createCategorySchema.safeParse({
        name: "Everyday Carry",
        slug: "Invalid Slug!",
      }).success
    ).toBe(false);

    expect(
      adminLoginSchema.safeParse({
        email: "admin@example.com",
        password: "secret",
      }).success
    ).toBe(true);
  });
});
