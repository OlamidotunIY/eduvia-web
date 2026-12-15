import { API_BASE_URL } from "@/shared/constant/api-constant";
import { apiClient } from "./http/api-client";

export const MAX_UPLOAD_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_UPLOAD_FILE_SIZE_LABEL = "25 MB";

export type UniversalUploadFolder =
  | "chat-attachments"
  | "documents"
  | "media"
  | "student-responses"
  | "org-logos"
  | "board-images"
  | "question-images"
  | "avatars";

export type UniversalFileCategory = "image" | "video" | "document" | "audio";

export interface UniversalUploadOptions {
  folder?: UniversalUploadFolder;
  orgId?: string;
  maxSizeBytes?: number;
}

export interface UploadedFileResult {
  url: string;
  name: string;
  size: string;
  sizeBytes: number;
  mimeType: string;
  category: UniversalFileCategory;
}

interface UploadUrlApiResponse {
  uploadUrl: string;
  fileUrl: string;
  isConfigured?: boolean;
}

interface DirectUploadApiResponse {
  url: string;
  name?: string;
  mimeType?: string;
  sizeBytes?: number;
}

export function formatUploadFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function classifyUploadCategory(file: {
  type?: string;
  name?: string;
}): UniversalFileCategory {
  const mime = (file.type ?? "").toLowerCase();
  const name = (file.name ?? "").toLowerCase();
  if (
    mime.startsWith("image/") ||
    /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(name)
  ) {
    return "image";
  }
  if (mime.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(name)) {
    return "video";
  }
  if (mime.startsWith("audio/") || /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(name)) {
    return "audio";
  }
  return "document";
}

function resolvePublicFileUrl(rawUrl: string): string {
  if (/^https?:\/\//i.test(rawUrl) || rawUrl.startsWith("data:")) {
    return rawUrl;
  }
  const base = (API_BASE_URL ?? "").replace(/\/+$/, "");
  const path = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
  return base ? `${base}${path}` : path;
}

/**
 * Universal module-independent file upload client.
 * Validates max allowed size, obtains an upload target from POST /uploads/url (signed cloud PUT when configured)
 * or falls back cleanly to POST /uploads (multipart), and returns the final public file URL.
 */
export async function uploadFileUniversal(
  file: File,
  options: UniversalUploadOptions = {},
): Promise<UploadedFileResult> {
  const maxBytes = options.maxSizeBytes ?? MAX_UPLOAD_FILE_SIZE_BYTES;
  if (file.size > maxBytes) {
    throw new Error(
      `"${file.name}" exceeds the maximum allowed size of ${formatUploadFileSize(maxBytes)}.`,
    );
  }

  const contentType = file.type || "application/octet-stream";
  const folder = options.folder ?? "media";
  let resolvedUrl: string | null = null;

  try {
    const { data } = await apiClient.post<UploadUrlApiResponse>("/uploads/url", {
      filename: file.name,
      contentType,
      folder,
      orgId: options.orgId,
      sizeBytes: file.size,
    });

    if (data.isConfigured && data.uploadUrl) {
      const putRes = await fetch(data.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Upload failed (HTTP ${putRes.status}).`);
      }
      resolvedUrl = resolvePublicFileUrl(data.fileUrl);
    }
  } catch (err) {
    // Only fall back to multipart upload if pre-signed metadata step didn't fail with a 400 validation error
    const status = (err as { response?: { status?: number } })?.response?.status;
    if (status === 400) {
      throw err;
    }
  }

  if (!resolvedUrl) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);
    if (options.orgId) {
      formData.append("orgId", options.orgId);
    }

    const { data } = await apiClient.post<DirectUploadApiResponse>(
      "/uploads",
      formData,
      {
        headers: { "Content-Type": undefined },
      },
    );
    resolvedUrl = resolvePublicFileUrl(data.url);
  }

  return {
    url: resolvedUrl,
    name: file.name,
    size: formatUploadFileSize(file.size),
    sizeBytes: file.size,
    mimeType: contentType,
    category: classifyUploadCategory(file),
  };
}
