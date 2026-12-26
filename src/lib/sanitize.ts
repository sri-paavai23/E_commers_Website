const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value) as object | null;
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively strips MongoDB operator keys (`$...`, keys containing `.`) and prototype
 * pollution keys (`__proto__`, `constructor`, `prototype`) from parsed JSON payloads.
 */
export function stripMongoOperators<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripMongoOperators(item)) as T;
  }

  if (isPlainObject(input)) {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input)) {
      if (FORBIDDEN_KEYS.has(key) || key.startsWith("$") || key.includes(".")) {
        continue;
      }
      clean[key] = stripMongoOperators(val);
    }
    return clean as T;
  }

  return input;
}

/**
 * Escapes special regular-expression characters before passing user search terms to `$regex`.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Removes ASCII control characters (except newline and tab) from user-supplied text.
 */
export function sanitizePlainText(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}
