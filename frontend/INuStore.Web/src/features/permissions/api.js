import { z } from "zod";
import { authenticatedRequest } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { queryClient } from "@/lib/queryClient.js";
import { ApiError } from "@/lib/api.js";

const permissionSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
});
const listSchema = z.object({ permissions: z.array(permissionSchema) });
const detailSchema = z.object({ permission: permissionSchema });
export const permissionKeys = (accountId) => ["permissions", accountId];

useAuthStore.subscribe(({ session }, { session: previous }) => {
  if (session?.account.id !== previous?.account.id) {
    void queryClient.cancelQueries({ queryKey: ["permissions"] });
    queryClient.removeQueries({ queryKey: ["permissions"] });
  }
});

export function permissionError(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403)
    return "You do not have permission to manage permissions.";
  if (error.status === 404) return "This permission no longer exists.";
  return error.message || "The request failed.";
}

async function request(
  action,
  { report, signal, method = "GET", body, schema } = {},
) {
  const route = "/api/v1/Permission/" + action;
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
    const parsed = schema?.safeParse(data.value);
    if (parsed && !parsed.success)
      throw new ApiError("The API returned invalid data.", { status });
    const value = parsed ? parsed.data : null;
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
        permissionError(error),
        undefined,
        true,
        Math.round(performance.now() - started),
      );
    throw error;
  }
}

export function getPermissions(options) {
  return request("GetAllPermissions", { ...options, schema: listSchema });
}
export function getPermissionById(permissionId, options) {
  return request("GetPermissionById?permissionId=" + permissionId, {
    ...options,
    schema: detailSchema,
  });
}
export function createPermission(body, options) {
  return request("CreatePermission", { ...options, method: "POST", body });
}
export function updatePermission(permissionId, body, options) {
  return request("UpdatePermission", {
    ...options,
    method: "PUT",
    body: { ...body, permissionId },
  });
}
export function deletePermission(permissionId, options) {
  return request("DeletePermission", {
    ...options,
    method: "DELETE",
    body: { permissionId },
  });
}
