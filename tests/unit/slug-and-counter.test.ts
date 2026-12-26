import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateUniqueSlug } from "@/lib/slug-helper";
import { Category } from "@/models/Category";
import { Counter, getNextOrderNumber } from "@/models/Counter";

describe("Slug generation & atomic order-number counter", () => {
  let replSet: MongoMemoryReplSet;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await mongoose.connect(replSet.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await replSet.stop();
  });

  beforeEach(async () => {
    await Category.deleteMany({});
    await Counter.deleteMany({});
  });

  it("auto-increments colliding slugs (-2, -3) and allows keeping own slug on edit", async () => {
    const firstSlug = await generateUniqueSlug(Category, "Everyday Carry");
    expect(firstSlug).toBe("everyday-carry");

    const firstDoc = await Category.create({
      name: "Everyday Carry",
      slug: firstSlug,
    });

    const secondSlug = await generateUniqueSlug(Category, "Everyday Carry");
    expect(secondSlug).toBe("everyday-carry-2");

    await Category.create({
      name: "Everyday Carry 2",
      slug: secondSlug,
    });

    const thirdSlug = await generateUniqueSlug(Category, "Everyday Carry");
    expect(thirdSlug).toBe("everyday-carry-3");

    const ownSlugOnEdit = await generateUniqueSlug(
      Category,
      "Everyday Carry",
      firstDoc._id.toString()
    );
    expect(ownSlugOnEdit).toBe("everyday-carry");
  });

  it("atomically generates sequential order numbers ORD-0001, ORD-0002, ...", async () => {
    const n1 = await getNextOrderNumber("order");
    const n2 = await getNextOrderNumber("order");
    const n3 = await getNextOrderNumber("order");

    expect(n1).toBe("ORD-0001");
    expect(n2).toBe("ORD-0002");
    expect(n3).toBe("ORD-0003");
  });
});
