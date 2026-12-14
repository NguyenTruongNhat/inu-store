import { z } from "zod";
import { authenticatedRequest } from "@/features/auth/session.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { ApiError } from "@/lib/api.js";
import { queryClient } from "@/lib/queryClient.js";

const listItemSchema = z.object({
  id: z.uuid(),
  userId: z.number().int(),
  eventType: z.string(),
  channel: z.string(),
  recipient: z.string(),
  subject: z.string().nullable(),
  status: z.string(),
  attemptCount: z.number().int().nonnegative(),
  createdAtUtc: z.iso.datetime(),
});

const listSchema = z.object({
  items: z.array(listItemSchema),
  pageSize: z.number().int().positive(),
  totalCount: z.number().int().nonnegative(),
  hasPreviousPage: z.boolean(),
  hasNextPage: z.boolean(),
});

const detailSchema = z.object({
  notification: listItemSchema.extend({
    body: z.string(),
    nextAttemptAtUtc: z.iso.datetime(),
    sentAtUtc: z.iso.datetime().nullable(),
    providerMessageId: z.string().nullable(),
  }),
});

const cacheKey = ["notifications"];
export const notificationKeys = (accountId) => [...cacheKey, accountId];

useAuthStore.subscribe(({ session }, { session: previous }) => {
  if (session?.account.id !== previous?.account.id) {
    void queryClient.cancelQueries({ queryKey: cacheKey });
    queryClient.removeQueries({ queryKey: cacheKey });
  }
});

export function notificationError(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403) return "Only admins can manage notifications.";
  if (error.status === 404) return "This notification no longer exists.";
  return error.message || "The request failed.";
}

async function request(action, { signal, schema, method = "GET", body } = {}) {
  const { data, status } = await authenticatedRequest(
    "/api/v1/Notification/" + action,
    { method, body, signal, includeResponse: true },
  );
  if (data?.isSuccess !== true) {
    throw new ApiError("The API returned an invalid result.", { status });
  }
  if (!schema) return;
  const parsed = schema.safeParse(data.value);
  if (!parsed.success) {
    throw new ApiError("The API returned invalid notification data.", {
      status,
    });
  }
  return parsed.data;
}

export function getNotifications(pageIndex, signal) {
  return request(`GetNotifications?pageIndex=${pageIndex}&pageSize=10`, {
    signal,
    schema: listSchema,
  });
}

export async function getNotification(notificationId, signal) {
  const { notification } = await request(
    "GetNotificationById?notificationId=" + encodeURIComponent(notificationId),
    { signal, schema: detailSchema },
  );
  return notification;
}

export function updateNotificationBody(notificationId, body) {
  return request("UpdateNotificationBody", {
    method: "PUT",
    body: { notificationId, body },
  });
}
