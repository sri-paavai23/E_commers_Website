import type { NextRequest } from "next/server";
import { ValidationError } from "@/lib/errors";
import { stripMongoOperators } from "@/lib/sanitize";

/**
 * Safely parses a JSON request body and strips any MongoDB operator (`$` / `.`)
 * or prototype-pollution keys before Zod validation.
 */
export async function readSanitizedJson(request: NextRequest): Promise<unknown> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ValidationError("Invalid JSON request body");
  }
  return stripMongoOperators(raw);
}
