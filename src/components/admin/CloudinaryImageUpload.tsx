"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Link2, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminFetch } from "@/lib/auth/client-csrf";

export interface UploadedImageItem {
  url: string;
  publicId: string;
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

interface SignResponse {
  ok: boolean;
  data?: {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    signature: string;
    folder: string;
  };
  error?: {
    message: string;
  };
}

interface CloudinaryUploadResponse {
  secure_url?: string;
  public_id?: string;
  error?: {
    message?: string;
  };
}

interface CloudinaryImageUploadProps {
  folder: "categories" | "products";
  multiple?: boolean;
  maxImages?: number;
  value: UploadedImageItem[];
  onChange: (images: UploadedImageItem[]) => void;
}

export function CloudinaryImageUpload({
  folder,
  multiple = false,
  maxImages = 8,
  value,
  onChange,
}: CloudinaryImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [manualUrl, setManualUrl] = useState("");

  const effectiveMax = multiple ? maxImages : 1;
  const remainingSlots = Math.max(0, effectiveMax - value.length);

  async function uploadSingleFile(file: File): Promise<UploadedImageItem> {
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      throw new Error(
        `${file.name}: Only JPEG, PNG, WebP, and AVIF images are allowed.`
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(`${file.name}: File size must be 5 MB or smaller.`);
    }

    const signRes = await adminFetch("/api/admin/upload/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        folder,
        fileType: file.type,
        fileSize: file.size,
      }),
    });

    const signJson = (await signRes.json()) as SignResponse;
    if (!signRes.ok || !signJson.ok || !signJson.data) {
      throw new Error(signJson.error?.message ?? "Failed to sign Cloudinary upload.");
    }

    const {
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder: cloudFolder,
    } = signJson.data;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", signature);
    formData.append("folder", cloudFolder);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const uploadJson = (await uploadRes.json()) as CloudinaryUploadResponse;
    if (!uploadRes.ok || !uploadJson.secure_url || !uploadJson.public_id) {
      throw new Error(uploadJson.error?.message ?? `Upload failed for ${file.name}.`);
    }

    return {
      url: uploadJson.secure_url,
      publicId: uploadJson.public_id,
    };
  }

  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      return;
    }

    const files = Array.from(fileList);
    if (!multiple && files.length > 1) {
      files.splice(1);
    }

    if (multiple && files.length > remainingSlots) {
      toast.error(`You can upload at most ${remainingSlots} more image(s).`);
      event.target.value = "";
      return;
    }

    setIsUploading(true);
    try {
      const uploaded: UploadedImageItem[] = [];
      for (const file of files) {
        const item = await uploadSingleFile(file);
        uploaded.push(item);
      }

      if (multiple) {
        onChange([...value, ...uploaded]);
      } else {
        onChange(uploaded.slice(0, 1));
      }
      toast.success(
        uploaded.length === 1
          ? "Image uploaded to Cloudinary"
          : `${uploaded.length} images uploaded to Cloudinary`
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Image upload failed");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  }

  function handleAddManualUrl(): void {
    const trimmed = manualUrl.trim();
    if (
      !trimmed.startsWith("https://") &&
      !trimmed.startsWith("http://") &&
      !trimmed.startsWith("/")
    ) {
      toast.error("Please enter a valid http(s) URL or relative / path");
      return;
    }

    if (multiple) {
      if (value.length >= effectiveMax) {
        toast.error(`Maximum of ${effectiveMax} images reached`);
        return;
      }
      onChange([...value, { url: trimmed, publicId: "" }]);
    } else {
      onChange([{ url: trimmed, publicId: "" }]);
    }
    setManualUrl("");
    setShowUrlInput(false);
  }

  function handleRemove(index: number): void {
    onChange(value.filter((_, idx) => idx !== index));
  }

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <div
          className={
            multiple
              ? "grid grid-cols-3 gap-2.5 sm:grid-cols-4"
              : "flex items-center gap-3"
          }
        >
          {value.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className={`group relative overflow-hidden rounded-xl border border-border bg-muted ${
                multiple ? "aspect-square" : "size-24 shrink-0"
              }`}
            >
              <Image
                src={img.url}
                alt={`Uploaded preview ${idx + 1}`}
                fill
                sizes="120px"
                className="object-cover"
              />
              <Button
                type="button"
                variant="destructive"
                size="icon-xs"
                aria-label={`Remove image ${idx + 1}`}
                onClick={() => handleRemove(idx)}
                className="absolute top-1.5 right-1.5 opacity-95 shadow-xs"
              >
                <Trash2 className="size-3" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple={multiple}
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading || (multiple && remainingSlots === 0)}
          onClick={() => fileInputRef.current?.click()}
          className="gap-1.5"
        >
          {isUploading ? (
            <>
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              {value.length === 0 ? (
                <Upload className="size-3.5" aria-hidden="true" />
              ) : (
                <ImagePlus className="size-3.5" aria-hidden="true" />
              )}
              <span>
                {multiple
                  ? `Upload Images (${value.length}/${effectiveMax})`
                  : value.length > 0
                    ? "Replace Image"
                    : "Upload Image"}
              </span>
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="gap-1.5 text-muted-foreground"
        >
          <Link2 className="size-3.5" aria-hidden="true" />
          <span>{showUrlInput ? "Hide URL input" : "Paste URL"}</span>
        </Button>
      </div>

      {showUrlInput && (
        <div className="flex items-center gap-2">
          <Input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            aria-label="Image URL"
          />
          <Button type="button" size="sm" onClick={handleAddManualUrl}>
            Add
          </Button>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Signed Cloudinary upload &middot; JPEG, PNG, WebP, or AVIF up to 5 MB.
      </p>
    </div>
  );
}
