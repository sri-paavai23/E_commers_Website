import { createHash } from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { ConfigurationError } from "@/lib/errors";
import { logger } from "@/lib/logger";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type CloudinaryFolder = "categories" | "products";

export interface SignedUploadPayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  maxFileSizeBytes: number;
  allowedMimeTypes: readonly string[];
}

function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const sortedQuery = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return createHash("sha1").update(`${sortedQuery}${apiSecret}`).digest("hex");
}

function getCloudinaryCredentials(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} {
  const env = getServerEnv();
  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    throw new ConfigurationError(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }

  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    apiSecret: env.CLOUDINARY_API_SECRET,
  };
}

/**
 * Generates a short-lived Cloudinary signed upload signature for direct browser uploads.
 */
export function createSignedCloudinaryUpload(
  folder: CloudinaryFolder
): SignedUploadPayload {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = `amazing-store/${folder}`;

  const signature = signCloudinaryParams(
    {
      folder: fullFolder,
      timestamp,
    },
    apiSecret
  );

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder: fullFolder,
    maxFileSizeBytes: MAX_IMAGE_FILE_SIZE_BYTES,
    allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
  };
}

/**
 * Deletes an image asset from Cloudinary by publicId.
 * Skips seed/external assets or unconfigured environments safely without throwing.
 */
export async function deleteCloudinaryImage(publicId: string): Promise<void> {
  const trimmed = publicId.trim();
  if (!trimmed || trimmed.startsWith("seed/")) {
    return;
  }

  const env = getServerEnv();
  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    return;
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams(
      {
        public_id: trimmed,
        timestamp,
      },
      env.CLOUDINARY_API_SECRET
    );

    const formData = new URLSearchParams({
      public_id: trimmed,
      api_key: env.CLOUDINARY_API_KEY,
      timestamp: String(timestamp),
      signature,
    });

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/destroy`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
      }
    );

    if (!response.ok) {
      logger.warn(
        { publicId: trimmed, status: response.status },
        "Cloudinary image cleanup returned non-OK status"
      );
    }
  } catch (error) {
    logger.warn({ err: error, publicId: trimmed }, "Failed to delete Cloudinary image");
  }
}

export async function deleteCloudinaryImages(publicIds: string[]): Promise<void> {
  const uniqueIds = Array.from(
    new Set(publicIds.map((id) => id.trim()).filter(Boolean))
  );
  await Promise.all(uniqueIds.map((id) => deleteCloudinaryImage(id)));
}
