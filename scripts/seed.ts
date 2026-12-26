import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { connectToDatabase } from "../src/lib/db";
import { validateServerEnv } from "../src/lib/env";
import { logger } from "../src/lib/logger";
import { createCategorySchema, createProductSchema } from "../src/lib/validators";
import { Category } from "../src/models/Category";
import { Counter } from "../src/models/Counter";
import { Product } from "../src/models/Product";

function loadEnvFile(filePath: string): void {
  if (!existsSync(filePath)) {
    return;
  }
  const content = readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

interface SeedCategory {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  imagePublicId: string;
  isActive: boolean;
  sortOrder: number;
}

interface SeedProduct {
  name: string;
  slug: string;
  description: string;
  price: number;
  offerPrice: number | null;
  images: Array<{ url: string; publicId: string }>;
  inStock: boolean;
  isActive: boolean;
  categorySlug: string;
}

const SEED_CATEGORIES: SeedCategory[] = [
  {
    name: "Everyday Carry",
    slug: "everyday-carry",
    description: "Durable bags, organizers, and daily essentials built to last.",
    imageUrl:
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
    imagePublicId: "seed/categories/everyday-carry",
    isActive: true,
    sortOrder: 1,
  },
  {
    name: "Desk & Workspace",
    slug: "desk-workspace",
    description: "Minimalist tools and accessories for calm, focused work.",
    imageUrl:
      "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=900&q=80",
    imagePublicId: "seed/categories/desk-workspace",
    isActive: true,
    sortOrder: 2,
  },
  {
    name: "Home & Living",
    slug: "home-living",
    description: "Thoughtfully crafted objects for warm, modern spaces.",
    imageUrl:
      "https://images.unsplash.com/photo-1513519245088-029294d44f0a?auto=format&fit=crop&w=900&q=80",
    imagePublicId: "seed/categories/home-living",
    isActive: true,
    sortOrder: 3,
  },
  {
    name: "Tech & Audio",
    slug: "tech-audio",
    description: "Clean-sounding audio gear, chargers, and travel tech.",
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
    imagePublicId: "seed/categories/tech-audio",
    isActive: true,
    sortOrder: 4,
  },
];

const SEED_PRODUCTS: SeedProduct[] = [
  // Category 1: Everyday Carry (5 products)
  {
    name: "Canvas Commuter Backpack",
    slug: "canvas-commuter-backpack",
    description:
      "Water-resistant waxed canvas backpack with padded 16-inch laptop sleeve and quick-access pocket.",
    price: 119,
    offerPrice: 99,
    images: [
      {
        url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/canvas-commuter-backpack",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "everyday-carry",
  },
  {
    name: "Full-Grain Leather Card Sleeve",
    slug: "full-grain-leather-card-sleeve",
    description:
      "Slim vegetable-tanned leather wallet holding up to 6 cards plus folded notes.",
    price: 45,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/leather-card-sleeve",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "everyday-carry",
  },
  {
    name: "Insulated Steel Flask 750ml",
    slug: "insulated-steel-flask-750ml",
    description:
      "Double-wall vacuum stainless bottle keeping drinks cold for 24 hours or hot for 12.",
    price: 34,
    offerPrice: 29,
    images: [
      {
        url: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/insulated-steel-flask",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "everyday-carry",
  },
  {
    name: "Ripstop Tech Organizer Pouch",
    slug: "ripstop-tech-organizer-pouch",
    description:
      "Clamshell zip pouch with elastic loops and mesh dividers for cables, SSDs, and adapters.",
    price: 38,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/ripstop-tech-pouch",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "everyday-carry",
  },
  {
    name: "Weatherproof Crossbody Sling",
    slug: "weatherproof-crossbody-sling",
    description:
      "Compact 4L everyday sling with magnetic buckle and concealed passport pocket.",
    price: 69,
    offerPrice: 59,
    images: [
      {
        url: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/crossbody-sling",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "everyday-carry",
  },

  // Category 2: Desk & Workspace (5 products)
  {
    name: "Solid Walnut Desk Tray",
    slug: "solid-walnut-desk-tray",
    description:
      "CNC-milled American walnut catchall tray with cork base for pens, keys, and earbuds.",
    price: 54,
    offerPrice: 46,
    images: [
      {
        url: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/walnut-desk-tray",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "desk-workspace",
  },
  {
    name: "Matte Aluminum Desk Lamp",
    slug: "matte-aluminum-desk-lamp",
    description:
      "Warm dimmable LED task lamp with precision-balanced arm and touch brightness dimmer.",
    price: 149,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1534073828943-f801091bb18c?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/aluminum-desk-lamp",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "desk-workspace",
  },
  {
    name: "Wool Felt Desk Mat",
    slug: "wool-felt-desk-mat",
    description:
      "Extra-wide merino felt mat that cushions wrists and defines your keyboard and mouse zone.",
    price: 49,
    offerPrice: 42,
    images: [
      {
        url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/wool-felt-desk-mat",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "desk-workspace",
  },
  {
    name: "Anodized Laptop Riser Stand",
    slug: "anodized-laptop-riser-stand",
    description:
      "Ergonomic aluminum stand lifting your laptop to eye level with open airflow channels.",
    price: 64,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/laptop-riser-stand",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "desk-workspace",
  },
  {
    name: "Brass Rollerball Pen & Notebook Set",
    slug: "brass-rollerball-pen-notebook-set",
    description:
      "Machined solid brass pen paired with a lay-flat 120gsm dot-grid hardcover notebook.",
    price: 42,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/brass-pen-notebook-set",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "desk-workspace",
  },

  // Category 3: Home & Living (5 products)
  {
    name: "Stoneware Pour-Over Coffee Set",
    slug: "stoneware-pour-over-coffee-set",
    description:
      "Matte ceramic coffee server and matching dripper engineered for balanced extraction.",
    price: 68,
    offerPrice: 58,
    images: [
      {
        url: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/stoneware-pour-over",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "home-living",
  },
  {
    name: "Merino Wool Throw Blanket",
    slug: "merino-wool-throw-blanket",
    description:
      "Soft breathable herringbone throw woven from ethically sourced merino wool.",
    price: 129,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/merino-throw-blanket",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "home-living",
  },
  {
    name: "Cedar & Bergamot Soy Candle",
    slug: "cedar-bergamot-soy-candle",
    description:
      "Hand-poured natural soy wax candle in reusable smoked glass with 55-hour burn time.",
    price: 32,
    offerPrice: 26,
    images: [
      {
        url: "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/cedar-soy-candle",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "home-living",
  },
  {
    name: "Fluted Ceramic Table Vase",
    slug: "fluted-ceramic-table-vase",
    description:
      "Wheel-thrown matte stoneware vase sized for dried botanicals or fresh stems.",
    price: 48,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/fluted-ceramic-vase",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "home-living",
  },
  {
    name: "Washed Linen Cushion Cover Pair",
    slug: "washed-linen-cushion-cover-pair",
    description:
      "Set of two breathable stonewashed European flax linen cushion covers with hidden zips.",
    price: 56,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/linen-cushion-pair",
      },
    ],
    inStock: false,
    isActive: true,
    categorySlug: "home-living",
  },

  // Category 4: Tech & Audio (5 products)
  {
    name: "Studio Wireless ANC Headphones",
    slug: "studio-wireless-anc-headphones",
    description:
      "Over-ear hybrid active noise-cancelling headphones with 40-hour battery and USB-C audio.",
    price: 199,
    offerPrice: 169,
    images: [
      {
        url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/studio-anc-headphones",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "tech-audio",
  },
  {
    name: "65W GaN Dual USB-C Charger",
    slug: "65w-gan-dual-usbc-charger",
    description:
      "Pocket-sized gallium nitride fast charger powering a laptop and phone simultaneously.",
    price: 44,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/65w-gan-charger",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "tech-audio",
  },
  {
    name: "Compact Mechanical Keyboard 75%",
    slug: "compact-mechanical-keyboard-75",
    description:
      "Hot-swappable wireless mechanical keyboard with PBT keycaps and tactile switches.",
    price: 139,
    offerPrice: 119,
    images: [
      {
        url: "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/mechanical-keyboard-75",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "tech-audio",
  },
  {
    name: "Magnetic Qi2 Wireless Stand",
    slug: "magnetic-qi2-wireless-stand",
    description:
      "Weighted aluminum magnetic charging stand delivering 15W fast wireless charging.",
    price: 59,
    offerPrice: null,
    images: [
      {
        url: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/magnetic-qi2-stand",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "tech-audio",
  },
  {
    name: "Braided USB-C 240W Cable 2m",
    slug: "braided-usbc-240w-cable-2m",
    description:
      "Reinforced nylon-braided USB-C to USB-C power and data cable with aluminum housings.",
    price: 22,
    offerPrice: 18,
    images: [
      {
        url: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=900&q=80",
        publicId: "seed/products/braided-usbc-cable",
      },
    ],
    inStock: true,
    isActive: true,
    categorySlug: "tech-audio",
  },
];

async function runSeed(): Promise<void> {
  loadEnvFile(path.resolve(process.cwd(), ".env.local"));
  loadEnvFile(path.resolve(process.cwd(), ".env"));

  validateServerEnv();
  const conn = await connectToDatabase();

  const categoryIdBySlug = new Map<string, string>();

  for (const rawCategory of SEED_CATEGORIES) {
    const validatedCategory = createCategorySchema.parse(rawCategory);
    const doc = await Category.findOneAndUpdate(
      { slug: validatedCategory.slug },
      { $set: validatedCategory },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    categoryIdBySlug.set(doc.slug, doc._id.toString());
  }

  for (const rawProduct of SEED_PRODUCTS) {
    const categoryId = categoryIdBySlug.get(rawProduct.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug: ${rawProduct.categorySlug}`);
    }

    const validatedProduct = createProductSchema.parse({
      name: rawProduct.name,
      slug: rawProduct.slug,
      description: rawProduct.description,
      price: rawProduct.price,
      offerPrice: rawProduct.offerPrice,
      images: rawProduct.images,
      inStock: rawProduct.inStock,
      isActive: rawProduct.isActive,
      category: categoryId,
    });

    await Product.findOneAndUpdate(
      { slug: validatedProduct.slug },
      { $set: validatedProduct },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
  }

  await Counter.findByIdAndUpdate(
    "order",
    { $setOnInsert: { seq: 0 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  logger.info(
    {
      categories: SEED_CATEGORIES.length,
      products: SEED_PRODUCTS.length,
    },
    "Database seed completed"
  );
  process.stdout.write(
    `Seeded ${SEED_CATEGORIES.length} categories, ${SEED_PRODUCTS.length} products, and verified order counter.\n`
  );

  await conn.disconnect();
}

runSeed().catch((error: unknown) => {
  logger.error({ err: error }, "Database seed failed");
  process.exit(1);
});
