import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { AppError, ConfigurationError, type ErrorDetails } from "@/lib/errors";
import { logger } from "@/lib/logger";

export interface ApiSuccessBody<T> {
  ok: true;
  data: T;
}

export interface ApiErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: ErrorDetails;
  };
}

export type ApiResponseBody<T> = ApiSuccessBody<T> | ApiErrorBody;

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json({ ok: true, data }, { status });
}

export function apiError(
  message: string,
  status: number,
  code: string,
  details?: ErrorDetails
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

function zodErrorToDetails(error: ZodError): ErrorDetails {
  const details: ErrorDetails = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    const existing = details[key] ?? [];
    existing.push(issue.message);
    details[key] = existing;
  }
  return details;
}

interface MongoDuplicateKeyError {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

function isMongoDuplicateKeyError(error: unknown): error is MongoDuplicateKeyError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as MongoDuplicateKeyError).code === 11000
  );
}

/**
 * Normalizes thrown errors into a consistent JSON error response without leaking internals.
 */
export function handleApiError(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof ConfigurationError) {
    logger.error({ err: error.message }, "Configuration validation failed");
    const clientMessage =
      process.env.NODE_ENV === "production"
        ? "Service configuration error"
        : error.message;
    return apiError(clientMessage, error.statusCode, error.code);
  }

  if (error instanceof AppError) {
    return apiError(error.message, error.statusCode, error.code, error.details);
  }

  if (error instanceof ZodError) {
    return apiError(
      "Invalid request data",
      400,
      "VALIDATION_ERROR",
      zodErrorToDetails(error)
    );
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const details: ErrorDetails = {};
    for (const [field, err] of Object.entries(error.errors)) {
      details[field] = [err.message];
    }
    return apiError("Database validation failed", 400, "VALIDATION_ERROR", details);
  }

  if (error instanceof mongoose.Error.CastError) {
    return apiError("Invalid identifier format", 400, "INVALID_ID");
  }

  if (isMongoDuplicateKeyError(error)) {
    const fields = error.keyPattern ? Object.keys(error.keyPattern) : [];
    const details: ErrorDetails | undefined =
      fields.length > 0
        ? Object.fromEntries(fields.map((f) => [f, ["Value already exists"]]))
        : undefined;
    return apiError("Duplicate record exists", 409, "CONFLICT", details);
  }

  logger.error({ err: error }, "Unhandled API error");
  return apiError("An unexpected error occurred", 500, "INTERNAL_ERROR");
}
