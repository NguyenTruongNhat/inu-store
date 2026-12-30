import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmAction, EditorSheet } from "@/components/ConsoleOverlays.jsx";
import { EmptyState, PageHeading } from "@/components/ConsolePage.jsx";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { ticketingError, ticketingKeys } from "@/lib/ticketing.js";
import { formatDate, formatPrice } from "@/lib/display.js";
import {
  DetailList,
  FilterSelect,
  Pager,
  QueryState,
  SearchForm,
  StatusBadge,
} from "@/components/ListControls.jsx";
import { useListParams } from "@/hooks/use-list-params.js";
import { cancelBooking, getBookings, getEvents } from "./api.js";

const statusOptions = ["Pending", "Confirmed", "Cancelled", "Expired"].map(
  (value) => ({ value, label: value }),
);

function BookingTable({ bookings, onSelect }) {
  return (
    <Table scrollLabel="Bookings table" className="min-w-[56rem]">
      <TableHeader>
        <TableRow>
          <TableHead>Booking</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Event</TableHead>
          <TableHead>Seat</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Held until</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {bookings.map((booking) => (
          <TableRow key={booking.id}>
            <TableCell>
              <Button
                variant="link"
                size="sm"
                className="px-0 font-mono"
                aria-label={"View booking " + booking.id}
                onClick={() => onSelect(booking)}
              >
                {booking.id.slice(0, 8)}
              </Button>
            </TableCell>
            <TableCell>{booking.userName}</TableCell>
            <TableCell className="max-w-64 whitespace-normal wrap-anywhere">
              {booking.eventName}
            </TableCell>
            <TableCell className="font-medium">{booking.seat}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatPrice(booking.amount)}
            </TableCell>
            <TableCell>
              <StatusBadge status={booking.status} />
            </TableCell>
            <TableCell>
              {booking.status === "Pending"
                ? formatDate(booking.expiresAtUtc)
                : "—"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function BookingsPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const keys = ticketingKeys(accountId);
  const client = useQueryClient();
  const returnFocus = useRef(null);
  const [panel, setPanel] = useState(null);
  const { page, getFilter, setFilter, setPage } = useListParams();
  const filters = {
    page,
    eventId: getFilter("eventId"),
    status: getFilter("status"),
    search: getFilter("search"),
  };
  const list = useQuery({
    queryKey: [...keys, "bookings", filters],
    queryFn: ({ signal }) => getBookings(filters, { signal }),
    placeholderData: keepPreviousData,
    // Pending bookings expire on their own.
    staleTime: 0,
    refetchInterval: 15_000,
    retry: false,
  });
  const eventList = useQuery({
    queryKey: [...keys, "events"],
    queryFn: getEvents,
    retry: false,
  });
  const cancellation = useMutation({
    mutationFn: cancelBooking,
    onSuccess: async () => {
      toast.success("Booking cancelled.");
      // Refresh first so focus does not return to a row that is removed.
      await client.invalidateQueries({ queryKey: keys });
      setPanel(null);
    },
  });
  const booking = panel?.booking;

  function show(mode) {
    cancellation.reset();
    setPanel({ mode, booking });
  }

  return (
    <>
      <PageHeading
        title="Bookings"
        description="Review bookings and cancel pending ones."
      />
      <Card className="min-w-0">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <SearchForm
              label="Search bookings"
              placeholder="Booking ID or customer"
              value={filters.search}
              onSearch={(value) => setFilter("search", value)}
            />
            <FilterSelect
              label="Event"
              allLabel="All events"
              value={filters.eventId}
              options={(eventList.data ?? []).map(({ id, name }) => ({
                value: String(id),
                label: name,
              }))}
              onChange={(value) => setFilter("eventId", value)}
            />
            <FilterSelect
              label="Status"
              allLabel="All statuses"
              value={filters.status}
              options={statusOptions}
              onChange={(value) => setFilter("status", value)}
            />
          </div>
          <QueryState query={list} label="bookings">
            {list.data?.totalCount ? (
              <BookingTable
                bookings={list.data.items}
                onSelect={(selected) =>
                  setPanel({ mode: "view", booking: selected })
                }
              />
            ) : (
              <EmptyState>No bookings match your filters.</EmptyState>
            )}
            {list.data && (
              <Pager
                page={page}
                data={list.data}
                label="bookings"
                onChange={setPage}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      {panel?.mode === "view" && (
        <EditorSheet
          title="Booking details"
          returnFocus={returnFocus}
          onClose={() => setPanel(null)}
        >
          <DetailList
            items={[
              ["Booking ID", booking.id],
              ["Status", <StatusBadge key="status" status={booking.status} />],
              ["Customer", booking.userName],
              ["Event", booking.eventName],
              ["Seat", booking.seat],
              ["Amount", formatPrice(booking.amount)],
              [
                "Created at",
                booking.createdAtUtc ? formatDate(booking.createdAtUtc) : "—",
              ],
              ["Hold expiry", formatDate(booking.expiresAtUtc)],
            ]}
          />
          {booking.status === "Pending" && (
            <Button
              className="self-start"
              variant="destructive"
              onClick={() => show("cancel")}
            >
              Cancel booking
            </Button>
          )}
        </EditorSheet>
      )}
      {panel?.mode === "cancel" && (
        <ConfirmAction
          title="Cancel booking"
          returnFocus={returnFocus}
          danger
          pending={cancellation.isPending}
          error={cancellation.isError && ticketingError(cancellation.error)}
          confirmLabel={
            cancellation.isPending ? "Cancelling…" : "Cancel booking"
          }
          onClose={() => show("view")}
          onConfirm={() => cancellation.mutate(booking.id)}
        >
          <p>
            Cancel the booking by <strong>{booking.userName}</strong> for seat{" "}
            {booking.seat} at {booking.eventName}? The seat becomes available
            again.
          </p>
        </ConfirmAction>
      )}
    </>
  );
}
