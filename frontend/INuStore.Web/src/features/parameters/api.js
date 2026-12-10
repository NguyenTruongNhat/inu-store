import { z } from "zod";
import { authenticatedRequest } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { queryClient } from "@/lib/queryClient.js";
import { ApiError } from "@/lib/api.js";

const responseSchema = z.object({
  parameter: z.object({ key: z.string(), value: z.string() }),
});
export const parameterKeys = (accountId) => ["parameters", accountId];

useAuthStore.subscribe(({ session }, { session: previous }) => {
  if (session?.account.id !== previous?.account.id) {
    void queryClient.cancelQueries({ queryKey: ["parameters"] });
    queryClient.removeQueries({ queryKey: ["parameters"] });
  }
});

export function parameterError(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403)
    return "You do not have permission to manage parameters.";
  if (error.status === 404) return "No parameter was found for this key.";
  if (error.status === 409) return "This parameter key already exists.";
  return error.message || "The request failed.";
}

async function request(action, { report, signal, method = "GET", body } = {}) {
  const route = "/api/v1/ApplicationParameter/" + action;
  const started = performance.now();
  try {
    const { data, status } = await authenticatedRequest(route, {
      method,
      body,
      signal,
      includeResponse: true,
    });
    if (data?.isSuccess !== true)
      throw new ApiError("The API returned an invalid result.", { status });
    let value = null;
    if (method === "GET") {
      const parsed = responseSchema.safeParse(data.value);
      if (!parsed.success)
        throw new ApiError("The API returned invalid data.", { status });
      value = parsed.data;
    }
    if (!signal?.aborted)
      report?.(
        method,
        route,
        status,
        value,
        undefined,
        true,
        Math.round(performance.now() - started),
      );
    return value;
  } catch (error) {
    if (!signal?.aborted)
      report?.(
        method,
        route,
        error.status,
        parameterError(error),
        undefined,
        true,
        Math.round(performance.now() - started),
      );
    throw error;
  }
}

export function getParameterByKey(key, options) {
  const query = new URLSearchParams({ key });
  return request("GetByKey?" + query.toString(), options);
}
export function createParameter(body, options) {
  return request("Create", { ...options, method: "POST", body });
}
export function updateParameter(body, options) {
  return request("Update", { ...options, method: "PUT", body });
}
