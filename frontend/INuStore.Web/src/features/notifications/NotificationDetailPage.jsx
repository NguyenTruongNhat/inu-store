import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { PageHeading } from "@/components/ConsolePage.jsx";
import FormField from "@/components/FormField.jsx";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useApiFormErrors } from "@/hooks/use-api-form-errors.js";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import {
  getNotification,
  notificationError,
  notificationKeys,
  updateNotificationBody,
} from "./api.js";
import { formatNotificationDate } from "./notificationDisplay.js";
import { notificationBodySchema } from "./notificationSchema.js";

function Metadata({ notification }) {
  const fields = [
    ["Status", notification.status],
    ["Recipient", notification.recipient],
    ["Subject", notification.subject ?? "—"],
    ["Event", notification.eventType],
    ["Channel", notification.channel],
    ["Attempts", notification.attemptCount],
    ["Created", formatNotificationDate(notification.createdAtUtc)],
    ["Next attempt", formatNotificationDate(notification.nextAttemptAtUtc)],
    ["Sent", formatNotificationDate(notification.sentAtUtc)],
    ["User ID", notification.userId],
    ["Provider message ID", notification.providerMessageId ?? "—"],
    ["Notification ID", notification.id],
  ];

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="wrap-anywhere font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function BodyEditor({ body, onSave, onCancel, onConflict }) {
  const {
    register,
    handleSubmit,
    setFocus,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(notificationBodySchema),
    defaultValues: { body },
  });
  const handleApiError = useApiFormErrors({
    setError,
    fields: ["body"],
    getMessage: notificationError,
  });

  useEffect(() => {
    setFocus("body");
  }, [setFocus]);

  async function save(values) {
    try {
      await onSave(values.body);
    } catch (error) {
      if (error.status === 409) {
        await onConflict();
      } else {
        handleApiError(error);
      }
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(save)}>
      <FieldGroup>
        <FormField label="Body (HTML source)" error={errors.body?.message}>
          <Textarea
            rows={10}
            className="font-mono"
            disabled={isSubmitting}
            {...register("body")}
          />
        </FormField>
        {errors.root && (
          <Alert variant="destructive">
            <AlertDescription>{errors.root.message}</AlertDescription>
          </Alert>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

export default function NotificationDetailPage() {
  const { notificationId } = useParams();
  const { search } = useLocation();
  const accountId = useAuthStore((state) => state.session?.account.id);
  const validId = z.uuid().safeParse(notificationId).success;

  return (
    <section
      aria-labelledby="page-title"
      className="flex min-w-0 flex-col gap-5"
    >
      <PageHeading title="Notification details">
        <Link
          className="underline underline-offset-4"
          to={{ pathname: "/notifications", search }}
        >
          Back to notifications
        </Link>
      </PageHeading>
      {validId ? (
        <NotificationDetail
          key={accountId + ":" + notificationId}
          accountId={accountId}
          notificationId={notificationId}
        />
      ) : (
        <Alert variant="destructive">
          <AlertDescription>Invalid notification ID.</AlertDescription>
        </Alert>
      )}
    </section>
  );
}

function NotificationDetail({ accountId, notificationId }) {
  const client = useQueryClient();
  const keys = notificationKeys(accountId);
  const detailKey = [...keys, "detail", notificationId];
  const [conflict, setConflict] = useState(false);
  const [editing, setEditing] = useState(false);
  const detail = useQuery({
    queryKey: detailKey,
    queryFn: ({ signal }) => getNotification(notificationId, signal),
    retry: false,
    refetchOnMount: "always",
  });
  const notification = detail.isFetchedAfterMount ? detail.data : undefined;
  const canEdit = notification?.status === "Pending" && !conflict;

  async function refreshAfterConflict() {
    setConflict(true);
    setEditing(false);
    await client.invalidateQueries({ queryKey: keys });
  }

  async function saveBody(body) {
    await updateNotificationBody(notificationId, body);
    if (useAuthStore.getState().session?.account.id !== accountId) return;

    client.setQueryData(
      detailKey,
      (current) => current && { ...current, body },
    );
    setEditing(false);
    toast.success("Notification body saved.");
    await client.invalidateQueries({ queryKey: keys });
  }

  return (
    <>
      {!detail.isFetchedAfterMount && !detail.isError && (
        <p role="status">Loading notification…</p>
      )}
      {conflict && (
        <Alert variant="destructive">
          <AlertDescription>
            The body could not be saved. The notification was no longer pending.
          </AlertDescription>
        </Alert>
      )}
      {detail.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {notificationError(detail.error)}
            <Button
              size="sm"
              variant="outline"
              onClick={() => detail.refetch()}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {notification && !detail.isError && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Delivery details</CardTitle>
            </CardHeader>
            <CardContent>
              <Metadata notification={notification} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <CardTitle>Body</CardTitle>
                {!canEdit && (
                  <p className="text-sm text-muted-foreground">
                    Only pending notifications can be edited.
                  </p>
                )}
              </div>
              {canEdit && !editing && (
                <Button size="sm" onClick={() => setEditing(true)}>
                  Edit body
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {canEdit && editing ? (
                <BodyEditor
                  body={notification.body}
                  onSave={saveBody}
                  onCancel={() => setEditing(false)}
                  onConflict={refreshAfterConflict}
                />
              ) : (
                <pre className="whitespace-pre-wrap wrap-anywhere rounded-md border bg-muted p-3 text-sm">
                  {notification.body}
                </pre>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
