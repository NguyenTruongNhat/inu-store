import { authenticatedRequest } from "@/features/auth/session.js";
import { ApiError } from "@/lib/api.js";
import {
  uploadedFileSchema,
  presignedUploadSchema,
  presignedDownloadSchema,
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

function reportRequest(report, method, route, status, value, started) {
  report?.(
    method,
    route,
    status,
    value,
    undefined,
    true,
    Math.round(performance.now() - started),
  );
}

export async function uploadDirect(file, { report, signal }) {
  const route = "/api/v1/Files/buffered";
  const started = performance.now();
  const form = new FormData();
  form.append("file", file, file.name);
  try {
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
    reportRequest(report, "POST", route, status, result.data, started);
    return result.data;
  } catch (error) {
    if (!signal.aborted)
      reportRequest(
        report,
        "POST",
        route,
        error.status,
        fileError(error),
        started,
      );
    throw error;
  }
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

export async function downloadDirect(id, { report, signal }) {
  const route = "/api/v1/Files/" + encodeURIComponent(id);
  const started = performance.now();
  try {
    const { data, status, headers } = await authenticatedRequest(route, {
      signal,
      responseType: "blob",
      includeResponse: true,
    });
    signal.throwIfAborted();
    if (!(data instanceof Blob))
      throw new ApiError("The API returned invalid file content.", { status });
    const name = downloadName(headers["content-disposition"], id);
    reportRequest(
      report,
      "GET",
      route,
      status,
      { id, fileName: name, size: data.size },
      started,
    );
    return { blob: data, name };
  } catch (error) {
    if (!signal.aborted)
      reportRequest(
        report,
        "GET",
        route,
        error.status,
        fileError(error),
        started,
      );
    throw error;
  }
}

export function presignedError(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403)
    return "You do not have permission to access this file.";
  if (error.status === 404)
    return "The uploaded file was not found. Check the file ID or upload the file again.";
  return error.message || "The request failed.";
}

async function requestPresigned(
  action,
  { method = "GET", body, schema, report, signal },
) {
  const route = "/api/v1/Files/" + action;
  const started = performance.now();
  try {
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
    const preview = { ...parsed.data };
    if (preview.url) preview.url = "[redacted]";
    if (preview.headers) preview.headers = "[redacted]";
    reportRequest(report, method, route, status, preview, started);
    return parsed.data;
  } catch (error) {
    if (!signal.aborted)
      reportRequest(
        report,
        method,
        route,
        error.status,
        presignedError(error),
        started,
      );
    throw error;
  }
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
export async function uploadToPresignedUrl(ticket, file, { report, signal }) {
  if (Date.parse(ticket.expiresAtUtc) <= Date.now())
    throw new ApiError("The upload URL has expired. Start a new upload.");
  const started = performance.now();
  let status;
  try {
    const response = await fetch(ticket.url, {
      method: "PUT",
      headers: ticket.headers,
      body: file,
      credentials: "omit",
      signal,
    });
    signal.throwIfAborted();
    status = response.status;
    if (!response.ok)
      throw new ApiError("S3 rejected the upload (HTTP " + status + ").", {
        status,
      });
    reportRequest(report, "PUT", "[S3 upload URL]", status, null, started);
  } catch (error) {
    const message =
      error instanceof TypeError
        ? "Could not reach S3. Check your connection and bucket CORS for this frontend origin, PUT and the required upload headers."
        : error.message;
    if (!signal.aborted)
      reportRequest(report, "PUT", "[S3 upload URL]", status, message, started);
    throw new Error(message, { cause: error });
  }
}
