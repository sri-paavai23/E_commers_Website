import { z } from "zod";
import { ConfigurationError } from "@/lib/errors";
import { getPublicEnv, publicEnvSchema, type PublicEnv } from "@/lib/public-env";

const emptyToUndefined = (val: unknown): unknown => {
  if (typeof val === "string" && val.trim() === "") {
    return undefined;
  }
  return val;
};

const optionalString = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).optional()
);
const optionalHttpsUrl = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .url("Must be a valid URL")
    .refine(
      (val) => val.startsWith("https://") || val.startsWith("http://"),
      "Must use http:// or https://"
    )
    .optional()
);

const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

const serverEnvSchema = publicEnvSchema
  .extend({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    MONGODB_URI: z
      .string()
      .trim()
      .min(1, "MONGODB_URI is required")
      .refine(
        (val) => val.startsWith("mongodb://") || val.startsWith("mongodb+srv://"),
        "MONGODB_URI must start with mongodb:// or mongodb+srv://"
      ),
    ADMIN_EMAIL: z.string().trim().email("ADMIN_EMAIL must be a valid email address"),
    ADMIN_PASSWORD_HASH: z
      .string()
      .trim()
      .regex(
        BCRYPT_HASH_REGEX,
        "ADMIN_PASSWORD_HASH must be a valid bcrypt hash ($2a$/$2b$/$2y$)"
      ),
    AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters long"),
    CLOUDINARY_CLOUD_NAME: optionalString,
    CLOUDINARY_API_KEY: optionalString,
    CLOUDINARY_API_SECRET: optionalString,
    UPSTASH_REDIS_REST_URL: optionalHttpsUrl,
    UPSTASH_REDIS_REST_TOKEN: optionalString,
    RESEND_API_KEY: optionalString,
    RESEND_FROM_EMAIL: z.preprocess(
      emptyToUndefined,
      z.string().trim().email("RESEND_FROM_EMAIL must be a valid email").optional()
    ),
    OWNER_NOTIFICATION_EMAIL: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .email("OWNER_NOTIFICATION_EMAIL must be a valid email")
        .optional()
    ),
    SENTRY_DSN: optionalHttpsUrl,
  })
  .superRefine((data, ctx) => {
    const cloudinaryValues = [
      data.CLOUDINARY_CLOUD_NAME,
      data.CLOUDINARY_API_KEY,
      data.CLOUDINARY_API_SECRET,
    ];
    const hasAnyCloudinary = cloudinaryValues.some(Boolean);
    const hasAllCloudinary = cloudinaryValues.every(Boolean);

    if (hasAnyCloudinary && !hasAllCloudinary) {
      if (!data.CLOUDINARY_CLOUD_NAME) {
        ctx.addIssue({
          code: "custom",
          path: ["CLOUDINARY_CLOUD_NAME"],
          message: "CLOUDINARY_CLOUD_NAME is required when Cloudinary is configured",
        });
      }
      if (!data.CLOUDINARY_API_KEY) {
        ctx.addIssue({
          code: "custom",
          path: ["CLOUDINARY_API_KEY"],
          message: "CLOUDINARY_API_KEY is required when Cloudinary is configured",
        });
      }
      if (!data.CLOUDINARY_API_SECRET) {
        ctx.addIssue({
          code: "custom",
          path: ["CLOUDINARY_API_SECRET"],
          message: "CLOUDINARY_API_SECRET is required when Cloudinary is configured",
        });
      }
    }

    const hasUpstashUrl = Boolean(data.UPSTASH_REDIS_REST_URL);
    const hasUpstashToken = Boolean(data.UPSTASH_REDIS_REST_TOKEN);
    if (hasUpstashUrl !== hasUpstashToken) {
      if (!hasUpstashUrl) {
        ctx.addIssue({
          code: "custom",
          path: ["UPSTASH_REDIS_REST_URL"],
          message: "UPSTASH_REDIS_REST_URL is required when Upstash token is set",
        });
      }
      if (!hasUpstashToken) {
        ctx.addIssue({
          code: "custom",
          path: ["UPSTASH_REDIS_REST_TOKEN"],
          message: "UPSTASH_REDIS_REST_TOKEN is required when Upstash URL is set",
        });
      }
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export { getPublicEnv, type PublicEnv };

let cachedServerEnv: ServerEnv | null = null;

function formatIssues(issues: z.ZodIssue[]): string {
  return issues
    .map((issue) => {
      const key = issue.path.length > 0 ? issue.path.join(".") : "env";
      return `  - ${key}: ${issue.message}`;
    })
    .join("\n");
}

/**
 * Validates all server and public environment variables at startup.
 * Fails fast with descriptive variable errors without exposing secret values.
 */
export function validateServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("Server environment variables cannot be accessed in the browser.");
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new ConfigurationError(
      `Environment validation failed:\n${formatIssues(parsed.error.issues)}`
    );
  }

  cachedServerEnv = parsed.data;
  return parsed.data;
}

/**
 * Returns cached, validated server environment variables.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("Server environment variables cannot be accessed in the browser.");
  }

  if (cachedServerEnv) {
    return cachedServerEnv;
  }

  return validateServerEnv();
}
