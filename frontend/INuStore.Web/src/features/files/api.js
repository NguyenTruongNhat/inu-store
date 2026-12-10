import { authenticatedRequest } from "@/features/auth/session.js";
import { ApiError } from "@/lib/api.js";
import { uploadedFileSchema } from "./fileSchema.js";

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
