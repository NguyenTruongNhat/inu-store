import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { EmptyState, PageHeading } from "@/components/ConsolePage.jsx";
import { QueryState } from "@/components/ListControls.jsx";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { formatPrice } from "@/lib/display.js";
import { ticketingError, ticketingKeys } from "@/lib/ticketing.js";
import { getEventById, getSeatMap, reserveTicket } from "./api.js";
import EventDetails from "./EventDetails.jsx";
import TicketSeatMap from "./TicketSeatMap.jsx";
import { useMyBookings } from "./useMyBookings.js";

function SeatPicker({ eventId, seats }) {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const client = useQueryClient();
  const navigate = useNavigate();
  const myBookings = useMyBookings();
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const yourHolds = (myBookings.data?.items ?? []).filter(
    (booking) =>
      booking.eventId === eventId &&
      booking.status === "Pending" &&
      booking.paymentStatus !== "RefundRequired",
  );
  const yourTicketIds = yourHolds.map(({ ticketId }) => ticketId);

  const chosenSeat = seats.find(
    ({ ticketId }) => ticketId === selectedTicketId,
  );
  const selectedSeat = chosenSeat?.status === "Available" ? chosenSeat : null;

  const refresh = () =>
    client.invalidateQueries({ queryKey: ticketingKeys(accountId) });
  const hold = useMutation({
    mutationFn: reserveTicket,
    onSuccess: async ({ bookingId }) => {
      // Checkout reads the booking from the refreshed list.
      await refresh();
      navigate(`/ticketmaster/events/${eventId}/checkout/${bookingId}`);
    },
    onError: () => {
      void refresh();
    },
  });
  // While holding, the seat map can already show this customer's own hold.
  const wasTaken =
    chosenSeat &&
    !selectedSeat &&
    !yourTicketIds.includes(chosenSeat.ticketId) &&
    hold.isIdle;

  function selectSeat(ticketId) {
    hold.reset();
    setSelectedTicketId(ticketId === selectedTicketId ? null : ticketId);
  }

  return (
    <>
      {hold.isError && (
        <Alert variant="destructive">
          <AlertDescription>{ticketingError(hold.error)}</AlertDescription>
        </Alert>
      )}
      {wasTaken && (
        <Alert variant="destructive">
          <AlertDescription>
            Seat {chosenSeat.row}
            {chosenSeat.number} was just taken. Choose another seat.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
        <TicketSeatMap
          seats={seats}
          selectedTicketId={selectedTicketId}
          yourTicketIds={yourTicketIds}
          disabled={hold.isPending}
          onSelect={selectSeat}
        />
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Your seat</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {selectedSeat ? (
              <p className="flex justify-between gap-4 font-medium">
                <span>
                  {selectedSeat.row}
                  {selectedSeat.number}
                </span>
                {formatPrice(selectedSeat.price)}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Choose a seat on the map.
              </p>
            )}
            <Button
              type="button"
              disabled={!selectedSeat || hold.isPending}
              onClick={() => hold.mutate(selectedSeat.ticketId)}
            >
              {hold.isPending ? "Holding…" : "Hold seat"}
            </Button>
            {yourHolds.map((booking) => (
              <Button key={booking.id} asChild variant="outline">
                <Link
                  to={`/ticketmaster/events/${eventId}/checkout/${booking.id}`}
                >
                  Continue with seat {booking.seat}
                </Link>
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export default function EventSeatsPage() {
  const eventId = Number(useParams().eventId);
  const accountId = useAuthStore((state) => state.session?.account.id);
  const keys = ticketingKeys(accountId);
  const detail = useQuery({
    queryKey: [...keys, "catalogEvent", eventId],
    queryFn: ({ signal }) => getEventById(eventId, { signal }),
  });
  const seatMap = useQuery({
    queryKey: [...keys, "seatMap", eventId],
    queryFn: ({ signal }) => getSeatMap(eventId, { signal }),
    enabled: detail.isSuccess,
    staleTime: 0,
    // Other customers hold, buy and release seats all the time.
    refetchInterval: 4000,
    refetchOnWindowFocus: true,
  });
  const event = detail.data;

  return (
    <>
      <PageHeading
        title={event?.name ?? "Event"}
        description={event?.performer.name ?? "Choose your seat."}
      >
        <Button asChild variant="ghost" size="sm" className="w-fit">
          <Link to="/ticketmaster">
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Events
          </Link>
        </Button>
      </PageHeading>
      <QueryState query={detail} label="event">
        {event && (
          <div className="grid gap-3">
            <Badge variant="secondary">{event.category}</Badge>
            <EventDetails
              startsAtUtc={event.startsAtUtc}
              location={`${event.venue.name}, ${event.venue.address}, ${event.venue.city}`}
            />
            {event.description && (
              <p className="max-w-prose text-sm whitespace-pre-line wrap-anywhere">
                {event.description}
              </p>
            )}
          </div>
        )}
        <QueryState query={seatMap} label="seat map">
          {seatMap.data?.length ? (
            <SeatPicker key={eventId} eventId={eventId} seats={seatMap.data} />
          ) : (
            <EmptyState>This event has no seats on sale.</EmptyState>
          )}
        </QueryState>
      </QueryState>
    </>
  );
}
