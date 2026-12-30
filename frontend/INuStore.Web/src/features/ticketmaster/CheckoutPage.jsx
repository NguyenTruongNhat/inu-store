import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { ConfirmAction } from "@/components/ConsoleOverlays.jsx";
import { PageHeading } from "@/components/ConsolePage.jsx";
import FormField from "@/components/FormField.jsx";
import { DetailList, QueryState } from "@/components/ListControls.jsx";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { formatDate, formatPrice } from "@/lib/display.js";
import { ticketingError, ticketingKeys } from "@/lib/ticketing.js";
import { cancelBooking, payBooking } from "./api.js";
import { useMyBookings } from "./useMyBookings.js";

// The fake payment gateway accepts only tok_success.
const testCards = [
  { token: "tok_success", label: "Test card – approved" },
  { token: "tok_fail", label: "Test card – declined" },
];

// Only shows the time left. The API decides when the hold ends.
function Countdown({ expiresAtUtc }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const seconds = Math.max(
    0,
    Math.ceil((Date.parse(expiresAtUtc) - now) / 1000),
  );
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainder = String(seconds % 60).padStart(2, "0");

  return (
    <div className="rounded-lg border bg-muted/50 p-3">
      <p className="text-sm text-muted-foreground">Seat held for</p>
      <p role="timer" className="text-2xl font-semibold tabular-nums">
        {minutes}:{remainder}
      </p>
    </div>
  );
}

function PaymentCard({ booking, seatMapPath }) {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const client = useQueryClient();
  const navigate = useNavigate();
  const returnFocus = useRef(null);
  const [paymentToken, setPaymentToken] = useState(testCards[0].token);
  const [isReleasing, setIsReleasing] = useState(false);

  const refresh = () =>
    client.invalidateQueries({ queryKey: ticketingKeys(accountId) });
  const payment = useMutation({
    mutationFn: payBooking,
    // Stay pending until the list shows the payment, so it cannot be sent twice.
    onSettled: refresh,
  });
  const release = useMutation({
    mutationFn: cancelBooking,
    onSuccess: () => {
      toast.success(`Seat ${booking.seat} released.`);
      navigate(seatMapPath);
    },
    onSettled: () => {
      void refresh();
    },
  });
  const isProcessing = payment.isPending || booking.paymentStatus === "Pending";

  return (
    <>
      <CardContent className="grid gap-4">
        <Countdown expiresAtUtc={booking.expiresAtUtc} />
        {payment.isError ? (
          <Alert variant="destructive">
            <AlertDescription>{ticketingError(payment.error)}</AlertDescription>
          </Alert>
        ) : (
          booking.paymentStatus === "Failed" &&
          !isProcessing && (
            <Alert variant="destructive">
              <AlertDescription>
                Your card was declined. Try again or use another card.
              </AlertDescription>
            </Alert>
          )
        )}
        <FormField
          label="Payment card"
          hint="Payments are simulated. No money is charged."
        >
          <NativeSelect
            className="w-full"
            value={paymentToken}
            disabled={isProcessing}
            onChange={(event) => setPaymentToken(event.target.value)}
          >
            {testCards.map(({ token, label }) => (
              <NativeSelectOption key={token} value={token}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <p role="status" className="text-sm text-muted-foreground empty:hidden">
          {isProcessing && "Processing payment…"}
        </p>
      </CardContent>
      <CardFooter className="flex-wrap gap-2">
        <Button
          type="button"
          disabled={isProcessing}
          onClick={() =>
            payment.mutate({ bookingId: booking.id, paymentToken })
          }
        >
          {isProcessing ? "Processing…" : "Pay " + formatPrice(booking.amount)}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isProcessing}
          onClick={() => {
            release.reset();
            setIsReleasing(true);
          }}
        >
          Release seat
        </Button>
      </CardFooter>
      {isReleasing && (
        <ConfirmAction
          title="Release seat"
          returnFocus={returnFocus}
          danger
          pending={release.isPending}
          error={release.isError && ticketingError(release.error)}
          confirmLabel={release.isPending ? "Releasing…" : "Release seat"}
          onClose={() => setIsReleasing(false)}
          onConfirm={() => release.mutate(booking.id)}
        >
          <p>
            Release seat {booking.seat} for {booking.eventName}? Other customers
            can book it right away.
          </p>
        </ConfirmAction>
      )}
    </>
  );
}

function BookingResult({ children }) {
  return (
    <>
      <CardContent>{children}</CardContent>
      <CardFooter>
        <Button asChild>
          <Link to="/ticketmaster/bookings">My bookings</Link>
        </Button>
      </CardFooter>
    </>
  );
}

function BookingCard({ booking, seatMapPath }) {
  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle className="wrap-anywhere">
          <h2>{booking.eventName}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <DetailList
          items={[
            ["Date", formatDate(booking.startsAtUtc)],
            ["Venue", booking.venueName],
            ["Seat", booking.seat],
            ["Price", formatPrice(booking.amount)],
          ]}
        />
      </CardContent>
      {booking.status === "Confirmed" ? (
        <BookingResult>
          <Alert role="status">
            <AlertDescription>
              Payment received. Seat {booking.seat} is yours.
            </AlertDescription>
          </Alert>
        </BookingResult>
      ) : booking.paymentStatus === "RefundRequired" ? (
        <BookingResult>
          <Alert variant="destructive">
            <AlertDescription>
              We received your payment, but the seat is no longer available. You
              are owed a refund of {formatPrice(booking.amount)}.
            </AlertDescription>
          </Alert>
        </BookingResult>
      ) : (
        <PaymentCard booking={booking} seatMapPath={seatMapPath} />
      )}
    </Card>
  );
}

export default function CheckoutPage() {
  const { eventId, bookingId } = useParams();
  const seatMapPath = "/ticketmaster/events/" + eventId;
  const list = useMyBookings();
  const booking = list.data?.items.find(({ id }) => id === bookingId);

  return (
    <>
      <PageHeading title="Checkout" description="Review and pay for your seat.">
        <Button asChild variant="ghost" size="sm" className="w-fit">
          <Link to={seatMapPath}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Seat map
          </Link>
        </Button>
      </PageHeading>
      <QueryState query={list} label="booking">
        {booking ? (
          <BookingCard
            key={booking.id}
            booking={booking}
            seatMapPath={seatMapPath}
          />
        ) : (
          <div className="grid max-w-lg justify-items-start gap-3">
            <Alert variant="destructive">
              <AlertDescription>
                This booking has expired or was released.
              </AlertDescription>
            </Alert>
            <Button asChild variant="outline">
              <Link to={seatMapPath}>Choose a seat</Link>
            </Button>
          </div>
        )}
      </QueryState>
    </>
  );
}
