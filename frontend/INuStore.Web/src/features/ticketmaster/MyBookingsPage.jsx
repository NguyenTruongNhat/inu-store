import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { EmptyState, PageHeading } from "@/components/ConsolePage.jsx";
import {
  DetailList,
  QueryState,
  StatusBadge,
} from "@/components/ListControls.jsx";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate, formatPrice } from "@/lib/display.js";
import EventDetails from "./EventDetails.jsx";
import { useMyBookings } from "./useMyBookings.js";

function MyBookingCard({ booking }) {
  const needsRefund = booking.paymentStatus === "RefundRequired";
  const isHeld = booking.status === "Pending" && !needsRefund;

  return (
    <Card className="h-full">
      <CardHeader>
        {needsRefund ? (
          <Badge variant="destructive">Refund needed</Badge>
        ) : (
          <StatusBadge status={booking.status} />
        )}
        <CardTitle className="mt-2 wrap-anywhere">
          <h2>{booking.eventName}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <EventDetails
          startsAtUtc={booking.startsAtUtc}
          location={booking.venueName}
        />
        <DetailList
          items={[
            ["Seat", booking.seat],
            ["Price", formatPrice(booking.amount)],
            ["Booking ID", booking.id],
            ...(isHeld
              ? [["Held until", formatDate(booking.expiresAtUtc)]]
              : []),
          ]}
        />
      </CardContent>
      {isHeld && (
        <CardFooter className="mt-auto">
          <Button asChild>
            <Link
              to={`/ticketmaster/events/${booking.eventId}/checkout/${booking.id}`}
            >
              {booking.paymentStatus === "Pending"
                ? "View payment"
                : "Continue to payment"}
              <span className="sr-only">
                {" "}
                for {booking.eventName}, seat {booking.seat}
              </span>
            </Link>
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

export default function MyBookingsPage() {
  const list = useMyBookings();

  return (
    <>
      <PageHeading
        title="My bookings"
        description="Your tickets and the seats you are holding."
      >
        <Button asChild variant="ghost" size="sm" className="w-fit">
          <Link to="/ticketmaster">
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Events
          </Link>
        </Button>
      </PageHeading>
      <QueryState query={list} label="bookings">
        {list.data?.items.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.data.items.map((booking) => (
              <li key={booking.id}>
                <MyBookingCard booking={booking} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>You have no bookings yet.</EmptyState>
        )}
        {list.data?.totalCount > list.data?.items.length && (
          <p className="text-sm text-muted-foreground">
            Showing your {list.data.items.length} newest bookings of{" "}
            {list.data.totalCount}.
          </p>
        )}
      </QueryState>
    </>
  );
}
