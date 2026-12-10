import { authenticatedRequest } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { queryClient } from "@/lib/queryClient.js";
import { ApiError } from "@/lib/api.js";
import { z } from "zod";

const userSchema = z.object({
  userId: z.number().int().positive(),
  userName: z.string(),
  email: z.string(),
});
const roleSchema = z.object({
  roleId: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
});

function readValue(route, value) {
  let schema;
  if (route.includes("/GetAllUsers?"))
    schema = z.object({
      items: z.array(userSchema),
      totalCount: z.number().int().nonnegative(),
      pageIndex: z.number(),
      pageSize: z.number(),
    });
  else if (route.includes("/GetUsersLazy?"))
    schema = z.object({
      items: z.array(userSchema),
      hasMore: z.boolean(),
      nextCursor: z.number().int().positive().nullable(),
    });
  else if (route.includes("/GetUserById?"))
    schema = z.object({ user: userSchema });
  else if (route.endsWith("/permissions"))
    schema = z.object({
      permissions: z.array(z.object({ id: z.number(), name: z.string() })),
    });
  else schema = z.object({ roles: z.array(roleSchema) });
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ApiError("The API returned invalid data.");
  return parsed.data;
}

export const userKeys = (accountId) => ["users", accountId];
export const userPosition = { current: null };

useAuthStore.subscribe(({ session }, { session: previous }) => {
  if (session?.account.id !== previous?.account.id) {
    void queryClient.cancelQueries({ queryKey: ["users"] });
    queryClient.removeQueries({ queryKey: ["users"] });
    userPosition.current = null;
  }
});

export function errorMessage(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403)
    return "You do not have permission to manage users.";
  if (error.status === 404) return "This user no longer exists.";
  return error.message || "The request failed.";
}

export async function userRequest(
  suffix,
  { report, method = "GET", body, signal } = {},
) {
  const route = suffix.startsWith("/api/") ? suffix : "/api/v1/User/" + suffix;
  const started = performance.now();
  try {
    const { data, status } = await authenticatedRequest(route, {
      method,
      body,
      signal,
      includeResponse: true,
    });
    report?.(
      method,
      route,
      status,
      data?.value ?? null,
      undefined,
      true,
      Math.round(performance.now() - started),
    );
    if (data?.isSuccess !== true || (method === "GET" && data.value == null)) {
      throw new ApiError("The API returned an invalid result.", { status });
    }
    return method === "GET" ? readValue(route, data.value) : data.value;
  } catch (error) {
    if (!signal?.aborted)
      report?.(
        method,
        route,
        error.status,
        errorMessage(error),
        undefined,
        true,
        Math.round(performance.now() - started),
      );
    throw error;
  }
}
