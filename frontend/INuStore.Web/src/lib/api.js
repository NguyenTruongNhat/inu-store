import axios from "axios";

export class ApiError extends Error {
  constructor(message, { status, code, errors } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

const api = axios.create({
  headers: { Accept: "application/json" },
  responseType: "text",
  // Handle HTTP errors and Result failures in the same interceptor.
  validateStatus: () => true,
});

async function handleResponse({ status, data, config, headers }) {
  if (status === 204) {
    return config.includeResponse ? { data: null, status } : null;
  }

  const isHttpSuccess = status >= 200 && status < 300;
  if (isHttpSuccess && config.responseType === "blob") {
    return config.includeResponse ? { data, status, headers } : data;
  }
  const responseText = data instanceof Blob ? await data.text() : data;
  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    if (isHttpSuccess) {
      throw new ApiError("The API returned invalid JSON.", { status });
    }
  }

  if (!isHttpSuccess || result?.isSuccess === false) {
    const message =
      result?.detail ||
      result?.error?.message ||
      (typeof result === "string" ? result : undefined) ||
      (isHttpSuccess
        ? "The request failed."
        : `The request failed (HTTP ${status}).`);
    throw new ApiError(message, {
      status,
      code: result?.error?.code,
      errors: result?.errors,
    });
  }

  return config.includeResponse ? { data: result, status } : result;
}

api.interceptors.response.use(handleResponse, (error) => {
  if (axios.isCancel(error)) {
    throw error;
  }

  throw new ApiError("Could not connect to the API.", {
    status: error.response?.status,
  });
});

export async function apiRequest(
  path,
  {
    method = "GET",
    body,
    accessToken,
    signal,
    includeResponse = false,
    timeout,
    responseType = "text",
  } = {},
) {
  if (!path.startsWith("/api/")) {
    throw new TypeError("API paths must start with /api/.");
  }

  const headers = {
    "Content-Type":
      body === undefined || body instanceof FormData
        ? false
        : "application/json",
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return api.request({
    url: path,
    method,
    headers,
    data:
      body === undefined || body instanceof FormData
        ? body
        : JSON.stringify(body),
    signal,
    includeResponse,
    timeout,
    responseType,
  });
}
