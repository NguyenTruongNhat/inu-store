import { z } from "zod";
import { authenticatedRequest } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { ApiError } from "@/lib/api.js";
import { queryClient } from "@/lib/queryClient.js";

const pageSize = 20;

export function pageOf(itemSchema) {
  return z.object({
    items: z.array(itemSchema),
    totalCount: z.number().int().nonnegative(),
    pageSize: z.number().int().positive(),
  });
}

const cacheKey = ["ticketing"];
export const ticketingKeys = (accountId) => [...cacheKey, accountId];

useAuthStore.subscribe(({ session }, { session: previous }) => {
  if (session?.account.id !== previous?.account.id) {
    void queryClient.cancelQueries({ queryKey: cacheKey });
    queryClient.removeQueries({ queryKey: cacheKey });
  }
});

export function ticketingError(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403)
    return "You do not have permission to manage ticketing.";
  return error.message || "The request failed.";
}

export async function request(
  route,
  { signal, schema, method = "GET", body } = {},
) {
  const { data, status } = await authenticatedRequest("/api/v1/" + route, {
    method,
    body,
    signal,
    includeResponse: true,
  });
  if (data?.isSuccess !== true)
    throw new ApiError("The API returned an invalid result.", { status });
  if (!schema) return;
  const parsed = schema.safeParse(data.value);
  if (!parsed.success)
    throw new ApiError("The API returned invalid ticketing data.", { status });
  return parsed.data;
}

// Leaves out empty filters so the API does not try to parse them.
export function toQueryString({ page, ...filters }) {
  const params = new URLSearchParams({ pageIndex: page, pageSize });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}
