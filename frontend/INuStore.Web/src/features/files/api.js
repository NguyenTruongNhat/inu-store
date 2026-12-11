import { authenticatedRequest } from "@/features/auth/session.js";
import { ApiError } from "@/lib/api.js";
import {
  uploadedFileSchema,
  presignedUploadSchema,
  presignedDownloadSchema,
  multipartSessionSchema,
  multipartPartSchema,
} from "./fileSchema.js";

export function fileError(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403)
    return "You do not have permission to access this file.";
  if (error.status === 404)
    return "No directly uploaded file was found with this ID.";
  if (error.status === 413) return "The file exceeds the server upload limit.";
  return error.message || "The request failed.";
}

export async function uploadDirect(file, { signal }) {
  const route = "/api/v1/Files/buffered";
  const form = new FormData();
  form.append("file", file, file.name);
  const { data, status } = await authenticatedRequest(route, {
    method: "POST",
    body: form,
    signal,
    includeResponse: true,
  });
  signal.throwIfAborted();
  const result = uploadedFileSchema.safeParse(data?.value);
  if (data?.isSuccess !== true || !result.success)
    throw new ApiError("The API returned invalid file data.", { status });
  return result.data;
}

function downloadName(disposition, id) {
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition ?? "");
  const plain = /filename="([^"]+)"|filename=([^;]+)/i.exec(disposition ?? "");
  let name = plain?.[1] || plain?.[2]?.trim() || id;
  if (encoded) {
    try {
      name = decodeURIComponent(encoded[1]);
    } catch {
      /* Fall back to the regular filename. */
    }
  }
  const baseName = name.split(/[\\/]/).at(-1);
  const safeName = Array.from(baseName)
    .filter(
      (character) =>
        character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127,
    )
    .join("");
  return safeName && safeName !== "." && safeName !== ".." ? safeName : id;
}

export async function downloadDirect(id, { signal }) {
  const route = "/api/v1/Files/" + encodeURIComponent(id);
  const { data, status, headers } = await authenticatedRequest(route, {
    signal,
    responseType: "blob",
    includeResponse: true,
  });
  signal.throwIfAborted();
  if (!(data instanceof Blob))
    throw new ApiError("The API returned invalid file content.", { status });
  const name = downloadName(headers["content-disposition"], id);
  return { blob: data, name };
}

export function presignedError(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403)
    return "You do not have permission to access this file.";
  if (error.status === 404)
    return "The requested file or upload session was not found.";
  return error.message || "The request failed.";
}

async function requestPresigned(
  action,
  { method = "GET", body, schema, signal },
) {
  const route = "/api/v1/Files/" + action;
  const { data, status } = await authenticatedRequest(route, {
    method,
    body,
    signal,
    includeResponse: true,
  });
  signal.throwIfAborted();
  const parsed = schema.safeParse(data?.value);
  if (data?.isSuccess !== true || !parsed.success)
    throw new ApiError("The API returned invalid file data.", { status });
  return parsed.data;
}

export function createPresignedUpload(file, options) {
  return requestPresigned("presigned-upload", {
    ...options,
    method: "POST",
    body: {
      fileName: file.name,
      contentType: file.type || "application/octet-stream",
    },
    schema: presignedUploadSchema,
  });
}
export function completePresignedUpload(id, options) {
  return requestPresigned(encodeURIComponent(id) + "/complete-upload", {
    ...options,
    method: "POST",
    schema: uploadedFileSchema,
  });
}
export function getPresignedDownload(id, options) {
  return requestPresigned(encodeURIComponent(id) + "/download", {
    ...options,
    schema: presignedDownloadSchema,
  });
}
export async function uploadToPresignedUrl(ticket, file, { signal }) {
  if (Date.parse(ticket.expiresAtUtc) <= Date.now())
    throw new ApiError("The upload URL has expired. Start a new upload.");
  try {
    const response = await fetch(ticket.url, {
      method: "PUT",
      headers: ticket.headers,
      body: file,
      credentials: "omit",
      signal,
    });
    signal.throwIfAborted();
    const status = response.status;
    if (!response.ok)
      throw new ApiError("S3 rejected the upload (HTTP " + status + ").", {
        status,
      });
  } catch (error) {
    const message =
      error instanceof TypeError
        ? "Could not reach S3. Check your connection and bucket CORS for this frontend origin, PUT and the required upload headers."
        : error.message;
    throw new Error(message, { cause: error });
  }
}

const multipartPath = "multipart-uploads/";
export function startMultipartUpload(file, options) {
  return requestPresigned("multipart-uploads", {
    ...options,
    method: "POST",
    body: {
      file: {
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
      },
      size: file.size,
    },
    schema: multipartSessionSchema,
  });
}
export function signMultipartPart(id, partNumber, options) {
  return requestPresigned(multipartPath + encodeURIComponent(id) + "/parts", {
    ...options,
    method: "POST",
    body: { partNumber },
    schema: multipartPartSchema,
  });
}
export function completeMultipartUpload(id, parts, options) {
  return requestPresigned(
    multipartPath + encodeURIComponent(id) + "/complete",
    { ...options, method: "POST", body: { parts }, schema: uploadedFileSchema },
  );
}
export async function abortMultipartUpload(id, { signal }) {
  const route = "/api/v1/Files/" + multipartPath + encodeURIComponent(id);
  const { status } = await authenticatedRequest(route, {
    method: "DELETE",
    signal,
    includeResponse: true,
  });
  signal.throwIfAborted();
  if (status !== 204)
    throw new ApiError("The API did not confirm cancellation.", { status });
}
export async function uploadMultipartPart(
  ticket,
  chunk,
  partNumber,
  { signal },
) {
  try {
    if (Date.parse(ticket.expiresAtUtc) <= Date.now())
      throw new Error(
        "The part upload URL has expired. Retry upload to get a new URL.",
      );
    const response = await fetch(ticket.url, {
      method: "PUT",
      body: chunk,
      credentials: "omit",
      signal,
    });
    signal.throwIfAborted();
    const status = response.status;
    if (!response.ok)
      throw new Error(
        "S3 rejected part " + partNumber + " (HTTP " + status + ").",
      );
    const eTag = response.headers.get("ETag");
    if (!eTag?.trim())
      throw new Error(
        "S3 did not expose ETag. Configure the bucket CORS ExposeHeaders to include ETag, then retry upload.",
      );
    return { partNumber, eTag };
  } catch (error) {
    const message =
      error instanceof TypeError
        ? "Could not reach S3. Check your connection and bucket CORS for PUT from this frontend origin."
        : error.message;
    throw new Error(message, { cause: error });
  }
}
