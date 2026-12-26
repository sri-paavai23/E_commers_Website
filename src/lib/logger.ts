import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";

export const logger = pino({
  level: isProduction ? "info" : "debug",
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "password",
      "passwordHash",
      "token",
      "AUTH_SECRET",
      "MONGODB_URI",
      "ADMIN_PASSWORD_HASH",
      "CLOUDINARY_API_SECRET",
      "UPSTASH_REDIS_REST_TOKEN",
    ],
    censor: "[REDACTED]",
  },
  base: {
    service: "amazing-store",
    env: process.env.NODE_ENV ?? "development",
  },
});
