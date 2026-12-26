import type { Model, Types } from "mongoose";
import { slugify } from "@/lib/format";

interface SlugModelDoc {
  _id: Types.ObjectId;
  slug: string;
}

/**
 * Generates a unique slug from a base string, automatically appending `-2`, `-3`, ... on collisions.
 */
export async function generateUniqueSlug<T extends SlugModelDoc>(
  model: Model<T>,
  rawInput: string,
  excludeId?: string
): Promise<string> {
  const base = slugify(rawInput) || "item";
  let candidate = base;
  let suffix = 2;

  while (true) {
    const query: Record<string, unknown> = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const exists = await model.exists(query);
    if (!exists) {
      return candidate;
    }

    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}
