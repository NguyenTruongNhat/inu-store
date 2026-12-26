import { z } from "zod";
import { authenticatedRequest } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { queryClient } from "@/lib/queryClient.js";
import { ApiError } from "@/lib/api.js";

const role = z.object({
  roleId: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
});
const permission = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
});
export const roleSchemas = {
  list: z.object({ roles: z.array(role) }),
  detail: z.object({
    role: role.extend({
      createdAtUtc: z.iso.datetime().nullish(),
      createdByUserId: z.number().int().nullish(),
      updatedAtUtc: z.iso.datetime().nullish(),
      updatedByUserId: z.number().int().nullish(),
      createdAtDisplay: z.string().nullish(),
      updatedAtDisplay: z.string().nullish(),
      createdByUserName: z.string().nullish(),
      updatedByUserName: z.string().nullish(),
    }),
  }),
  assigned: z.object({
    roleId: z.number().int().positive(),
    permissions: z.array(permission),
  }),
  catalog: z.object({ permissions: z.array(permission) }),
};
export const roleKeys = (accountId) => ["roles", accountId];
export const isBuiltIn = (name) =>
  ["admin", "manager", "staff", "customer", "shipper"].includes(
    name.toLowerCase(),
  );

useAuthStore.subscribe(({ session }, { session: previous }) => {
  if (session?.account.id !== previous?.account.id) {
    void queryClient.cancelQueries({ queryKey: ["roles"] });
    queryClient.removeQueries({ queryKey: ["roles"] });
  }
});

export function roleError(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403)
    return "You do not have permission to manage roles.";
  if (error.status === 404)
    return "The requested role or permission no longer exists.";
  return error.message || "The request failed.";
}

export async function roleRequest(
  path,
  { schema, method = "GET", body, signal } = {},
) {
  const route = path.startsWith("/api/") ? path : "/api/v1/Role/" + path;
  const { data, status } = await authenticatedRequest(route, {
    method,
    body,
    signal,
    includeResponse: true,
  });
  if (data?.isSuccess !== true)
    throw new ApiError("The API returned an invalid result.", { status });
  const parsed = schema?.safeParse(data.value);
  if (parsed && !parsed.success)
    throw new ApiError("The API returned invalid data.", { status });
  return parsed ? parsed.data : null;
}
