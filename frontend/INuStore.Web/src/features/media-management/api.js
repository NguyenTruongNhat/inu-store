import { z } from "zod";
import { authenticatedRequest } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { ApiError } from "@/lib/api.js";
import { queryClient } from "@/lib/queryClient.js";

const apiRoot = "/api/v1/MediaManagement";
const cacheKey = ["media-management"];
export const mediaIdSchema = z.uuid();

const fileSchema = z.object({
  id: mediaIdSchema,
  originalFileName: z.string(),
  contentType: z.string(),
  size: z.number().int().nonnegative(),
  storageProvider: z.string(),
  createdAtUtc: z.iso.datetime({ offset: true }),
});

const listSchema = z.object({
  items: z.array(fileSchema),
  pageSize: z.number().int().positive(),
  totalCount: z.number().int().nonnegative(),
  hasPreviousPage: z.boolean(),
  hasNextPage: z.boolean(),
});

const detailSchema = fileSchema.extend({ storageKey: z.string() });
const previewTypes = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "video/mp4",
  "video/webm",
  "application/pdf",
];
const previewLinkSchema = z.object({
  url: z.url({ protocol: /^https?$/ }),
  contentType: z.enum(previewTypes),
  expiresAtUtc: z.iso.datetime({ offset: true }),
});

export const mediaKeys = (accountId) => [...cacheKey, accountId];

useAuthStore.subscribe(({ session }, { session: previous }) => {
  const previousId = previous?.account.id;
  if (previousId == null || previousId === session?.account.id) return;

  const queryKey = mediaKeys(previousId);
  void queryClient.cancelQueries({ queryKey });
  queryClient.removeQueries({ queryKey });
});

async function readMedia(path, schema, signal) {
  const { data, status } = await authenticatedRequest(path, {
    signal,
    includeResponse: true,
  });
  const parsed = schema.safeParse(data?.value);

  if (data?.isSuccess !== true || !parsed.success) {
    throw new ApiError("The API returned invalid media data.", { status });
  }

  return parsed.data;
}

export function getMediaFiles(page, signal) {
  return readMedia(
    `${apiRoot}?pageIndex=${page}&pageSize=10`,
    listSchema,
    signal,
  );
}

export function getMediaFile(id, signal) {
  return readMedia(
    `${apiRoot}/${encodeURIComponent(id)}`,
    detailSchema,
    signal,
  );
}

export async function getMediaPreview(id, signal) {
  const { data, status } = await authenticatedRequest(
    apiRoot + "/" + encodeURIComponent(id) + "/preview",
    { signal, responseType: "blob", includeResponse: true },
  );
  if (data instanceof Blob) {
    const contentType = data.type.split(";")[0];
    if (contentType === "text/csv" || previewTypes.includes(contentType)) {
      return { contentType, blob: data };
    }
    if (contentType === "application/json") {
      const envelope = JSON.parse(await data.text());
      const link = previewLinkSchema.safeParse(envelope?.value);
      if (envelope?.isSuccess === true && link.success) {
        if (Date.parse(link.data.expiresAtUtc) <= Date.now()) {
          throw new Error("The preview link expired. Try again.");
        }
        return link.data;
      }
    }
  }
  throw new ApiError("The API returned invalid preview data.", { status });
}

export function mediaError(error) {
  if (error.status === 401) return "Your session has expired.";
  if (error.status === 403) return "Only admins can access Media Management.";
  if (error.status === 404) return "This file was not found.";
  if (error.status === 413) return "This file exceeds the preview size limit.";
  if (error.status === 415)
    return "This file type is not supported for preview.";
  return error.message || "Could not load media data.";
}
