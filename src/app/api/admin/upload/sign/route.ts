import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdminMutation } from "@/lib/auth/guard";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_FILE_SIZE_BYTES,
  createSignedCloudinaryUpload,
} from "@/lib/cloudinary";
import { RateLimitError } from "@/lib/errors";
import { checkUploadRateLimit, getClientIp } from "@/lib/rate-limit";
import { readSanitizedJson } from "@/lib/request-json";

const signUploadSchema = z.object({
  folder: z.enum(["categories", "products"]),
  fileType: z.enum(ALLOWED_IMAGE_MIME_TYPES, {
    message: "Only JPEG, PNG, WebP, and AVIF images are allowed",
  }),
  fileSize: z
    .number()
    .int()
    .positive("File cannot be empty")
    .max(MAX_IMAGE_FILE_SIZE_BYTES, "Image must be 5 MB or smaller"),
});

export async function POST(request: NextRequest): Promise<Response> {
  await connection();

  try {
    await requireAdminMutation(request);

    const clientIp = getClientIp(request);
    const rateLimit = await checkUploadRateLimit(clientIp);
    if (!rateLimit.allowed) {
      throw new RateLimitError(
        "Too many upload requests. Please wait a moment and try again."
      );
    }

    const body = await readSanitizedJson(request);
    const parsed = signUploadSchema.parse(body);
    const payload = createSignedCloudinaryUpload(parsed.folder);

    return apiSuccess(payload);
  } catch (error) {
    return handleApiError(error);
  }
}
