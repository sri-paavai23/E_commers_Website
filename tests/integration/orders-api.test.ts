import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    connection: vi.fn(async () => undefined),
  };
});

import { POST } from "@/app/api/orders/route";
import { Category } from "@/models/Category";
import { Counter } from "@/models/Counter";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";

function makeOrderRequest(
  body: Record<string, unknown>,
  ip = "198.51.100.10"
): NextRequest {
  return new NextRequest("http://localhost:3000/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/orders integration (replica set)", () => {
  let replSet: MongoMemoryReplSet;
  let activeProductId: string;
  let discountedProductId: string;
  let outOfStockProductId: string;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    process.env.MONGODB_URI = replSet.getUri();
    process.env.AUTH_SECRET = "test-auth-secret-with-at-least-32-characters";
    process.env.ADMIN_EMAIL = "admin@example.com";
    process.env.ADMIN_PASSWORD_HASH =
      "$2b$12$MC5Evin0Z5w8TW/ik7GTxORX2OHS6f9uTUranr0HT.IjH4pJqCYre";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";

    await mongoose.connect(replSet.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await replSet.stop();
  });

  beforeEach(async () => {
    await Promise.all([
      Category.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Counter.deleteMany({}),
    ]);

    const category = await Category.create({
      name: "Everyday Carry",
      slug: "everyday-carry",
      isActive: true,
      sortOrder: 1,
    });

    const p1 = await Product.create({
      name: "Canvas Backpack",
      slug: "canvas-backpack",
      description: "Waxed canvas pack",
      price: 120,
      offerPrice: null,
      inStock: true,
      isActive: true,
      category: category._id,
    });

    const p2 = await Product.create({
      name: "Leather Card Sleeve",
      slug: "leather-card-sleeve",
      description: "Slim sleeve",
      price: 50,
      offerPrice: 39.5,
      inStock: true,
      isActive: true,
      category: category._id,
    });

    const p3 = await Product.create({
      name: "Sold Out Sling",
      slug: "sold-out-sling",
      description: "Out of stock item",
      price: 75,
      offerPrice: null,
      inStock: false,
      isActive: true,
      category: category._id,
    });

    activeProductId = p1._id.toString();
    discountedProductId = p2._id.toString();
    outOfStockProductId = p3._id.toString();
  });

  const baseCustomer = {
    name: "Priya Nair",
    phone: "9876543210",
    email: "priya@example.com",
    address: "18 Residency Road",
    city: "Bengaluru",
    pincode: "560025",
  };

  it("creates a valid order inside a transaction, recomputes total, and snapshots items", async () => {
    const idempotencyKey = randomUUID();
    const res = await POST(
      makeOrderRequest(
        {
          customer: baseCustomer,
          note: "Call before delivery",
          honeypot: "",
          idempotencyKey,
          items: [
            { product: activeProductId, quantity: 1 },
            { product: discountedProductId, quantity: 2 },
          ],
        },
        "198.51.100.11"
      )
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      ok: boolean;
      data: { orderNumber: string; totalAmount: number };
    };
    expect(json.ok).toBe(true);
    expect(json.data.orderNumber).toBe("ORD-0001");
    // 120 * 1 + 39.5 * 2 = 199
    expect(json.data.totalAmount).toBe(199);

    const saved = await Order.findOne({ orderNumber: "ORD-0001" }).lean();
    expect(saved).not.toBeNull();
    expect(saved?.items).toHaveLength(2);
    expect(saved?.status).toBe("NEW");

    // Repeating same idempotencyKey returns existing order without duplicating
    const duplicateRes = await POST(
      makeOrderRequest(
        {
          customer: baseCustomer,
          note: "Call before delivery",
          honeypot: "",
          idempotencyKey,
          items: [{ product: activeProductId, quantity: 1 }],
        },
        "198.51.100.12"
      )
    );
    expect(duplicateRes.status).toBe(200);
    const dupJson = (await duplicateRes.json()) as {
      data: { orderNumber: string };
    };
    expect(dupJson.data.orderNumber).toBe("ORD-0001");
    expect(await Order.countDocuments({})).toBe(1);
  });

  it("rejects tampered price fields inside order items", async () => {
    const res = await POST(
      makeOrderRequest(
        {
          customer: baseCustomer,
          honeypot: "",
          idempotencyKey: randomUUID(),
          items: [{ product: activeProductId, quantity: 1, price: 0.01 }],
        },
        "198.51.100.13"
      )
    );

    expect(res.status).toBe(400);
    const json = (await res.json()) as {
      ok: boolean;
      error: { code: string };
    };
    expect(json.ok).toBe(false);
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects out-of-stock items with a clear error", async () => {
    const res = await POST(
      makeOrderRequest(
        {
          customer: baseCustomer,
          honeypot: "",
          idempotencyKey: randomUUID(),
          items: [{ product: outOfStockProductId, quantity: 1 }],
        },
        "198.51.100.14"
      )
    );

    expect(res.status).toBe(400);
    const json = (await res.json()) as {
      ok: boolean;
      error: { message: string };
    };
    expect(json.ok).toBe(false);
    expect(json.error.message).toContain("Sold Out Sling");
  });

  it("rejects submissions that fill the hidden honeypot field", async () => {
    const res = await POST(
      makeOrderRequest(
        {
          customer: baseCustomer,
          honeypot: "https://spam-bot.example",
          idempotencyKey: randomUUID(),
          items: [{ product: activeProductId, quantity: 1 }],
        },
        "198.51.100.15"
      )
    );

    expect(res.status).toBe(400);
    expect(await Order.countDocuments({})).toBe(0);
  });

  it("rate-limits excessive order attempts from the same IP", async () => {
    const noisyIp = "203.0.113.77";
    let lastStatus = 0;

    for (let i = 0; i < 9; i += 1) {
      const res = await POST(
        makeOrderRequest(
          {
            customer: baseCustomer,
            honeypot: "",
            idempotencyKey: randomUUID(),
            items: [{ product: activeProductId, quantity: 1 }],
          },
          noisyIp
        )
      );
      lastStatus = res.status;
    }

    expect(lastStatus).toBe(429);
  });
});
