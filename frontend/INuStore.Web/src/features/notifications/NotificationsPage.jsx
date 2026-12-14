import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router";
import { EmptyState, PageHeading } from "@/components/ConsolePage.jsx";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import {
  getNotifications,
  notificationError,
  notificationKeys,
} from "./api.js";
import { formatNotificationDate } from "./notificationDisplay.js";

const maxPage = Math.floor(2147483647 / 100);
const statusVariants = {
  Pending: "outline",
  Sent: "secondary",
  Failed: "destructive",
};

function NotificationTable({ items, search }) {
  return (
    <Card className="min-w-0 py-0">
      <Table
        scrollLabel="Scrollable notifications table"
        aria-label="Notifications"
      >
        <TableHeader>
          <TableRow>
            <TableHead>Recipient</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Event</TableHead>
            <TableHead>Channel</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Attempts</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((notification) => (
            <TableRow key={notification.id}>
              <TableCell className="font-medium">
                {notification.recipient}
              </TableCell>
              <TableCell className="max-w-64 whitespace-normal wrap-anywhere">
                {notification.subject ?? "—"}
              </TableCell>
              <TableCell>{notification.eventType}</TableCell>
              <TableCell>{notification.channel}</TableCell>
              <TableCell>
                <Badge
                  variant={statusVariants[notification.status] ?? "outline"}
                >
                  {notification.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {notification.attemptCount}
              </TableCell>
              <TableCell>
                {formatNotificationDate(notification.createdAtUtc)}
              </TableCell>
              <TableCell className="text-right">
                <Button size="sm" variant="outline" asChild>
                  <Link
                    to={{
                      pathname: "/notifications/" + notification.id,
                      search,
                    }}
                  >
                    View details
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

export default function NotificationsPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const [params, setParams] = useSearchParams();
  const { search } = useLocation();
  const requestedPage = Number(params.get("page"));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, maxPage)
      : 1;

  const query = useQuery({
    queryKey: [...notificationKeys(accountId), "list", page],
    queryFn: ({ signal }) => getNotifications(page, signal),
    retry: false,
  });
  const data = query.data;
  const lastPage = data
    ? Math.max(1, Math.ceil(data.totalCount / data.pageSize))
    : 1;

  useEffect(() => {
    if (data && page > lastPage) {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set("page", lastPage);
          return next;
        },
        { replace: true },
      );
    }
  }, [data, lastPage, page, setParams]);

  function changePage(nextPage) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.set("page", nextPage);
      return next;
    });
  }

  return (
    <section
      aria-labelledby="page-title"
      className="flex min-w-0 flex-col gap-5"
    >
      <PageHeading
        title="Notifications"
        description="Review notification delivery and edit pending messages."
      />

      {query.isPending && <p role="status">Loading notifications…</p>}
      {query.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {notificationError(query.error)}
            <Button size="sm" variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {data &&
        !query.isError &&
        page <= lastPage &&
        (data.items.length === 0 ? (
          <EmptyState>No notifications found.</EmptyState>
        ) : (
          <>
            <NotificationTable items={data.items} search={search} />
            <nav
              aria-label="Notification pages"
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <p className="text-sm text-muted-foreground">
                Page {page} of {lastPage}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.hasPreviousPage}
                  onClick={() => changePage(page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.hasNextPage || page >= maxPage}
                  onClick={() => changePage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </nav>
          </>
        ))}
    </section>
  );
}
