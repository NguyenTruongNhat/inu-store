import { ArrowLeft, CalendarDays, MapPin, Ticket } from "lucide-react";
import { useEffect, useReducer, useRef, useState } from "react";
import { EmptyState, PageHeading } from "@/components/ConsolePage.jsx";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createDemoState, demoReducer } from "./demoBooking.js";
import { events, getSeatPrice } from "./mockData.js";
import TicketSeatMap from "./TicketSeatMap.jsx";

const currency = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

function EventDetails({ event }) {
  return (
    <div className="grid gap-1 text-sm text-muted-foreground">
      <p className="flex items-center gap-2">
        <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
        {event.date}
      </p>
      <p className="flex items-center gap-2">
        <MapPin className="size-4 shrink-0" aria-hidden="true" />
        {event.venue}, {event.city}
      </p>
    </div>
  );
}

function EventCatalog({ onOpen }) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase("vi-VN");
  const matches = events.filter((event) =>
    event.name.toLocaleLowerCase("vi-VN").includes(query),
  );

  return (
    <section className="grid gap-4" aria-labelledby="ticket-events">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="ticket-events" className="text-xl font-semibold tracking-tight">
          Sự kiện sắp diễn ra
        </h2>
        <div className="grid w-full gap-1.5 sm:w-64">
          <Label htmlFor="ticket-search">Tìm theo tên sự kiện</Label>
          <Input
            id="ticket-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>
      {matches.length === 0 ? (
        <EmptyState>Không tìm thấy sự kiện phù hợp.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {matches.map((event) => (
            <li key={event.id}>
              <Card className="h-full">
                <CardHeader>
                  <Badge variant="secondary">{event.category}</Badge>
                  <CardTitle className="mt-2">
                    <h3>{event.name}</h3>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <EventDetails event={event} />
                </CardContent>
                <CardFooter className="mt-auto flex-wrap justify-between gap-2">
                  <span className="font-medium">
                    Từ {currency.format(event.basePrice)}
                  </span>
                  <Button type="button" onClick={() => onOpen(event.id)}>
                    Xem sơ đồ ghế<span className="sr-only"> {event.name}</span>
                  </Button>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function OrderDetails({ seat, price }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
      <dt className="text-muted-foreground">Ghế</dt>
      <dd className="text-right font-medium">{seat}</dd>
      <dt className="text-muted-foreground">Giá vé</dt>
      <dd className="text-right font-medium">{currency.format(price)}</dd>
    </dl>
  );
}

function BookingScreen({ event, state, send }) {
  const { selectedSeat, conflictSeat, seats, bookings, now } = state;
  const openBookings = bookings.filter(
    (booking) =>
      booking.eventId === event.id &&
      !booking.ticketCode &&
      booking.expiresAt > now,
  );

  return (
    <section className="grid gap-4" aria-labelledby="ticket-event">
      <div className="grid gap-2">
        <h2 id="ticket-event" className="text-xl font-semibold tracking-tight">
          {event.name}
        </h2>
        <EventDetails event={event} />
      </div>
      {conflictSeat && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            Ghế {conflictSeat} vừa được người khác giữ. Sơ đồ đã cập nhật, bạn
            có thể chọn ghế khác.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
        <TicketSeatMap
          statuses={seats}
          selectedSeat={selectedSeat}
          onSelect={(seat) => send("select", { seat })}
        />
        <Card>
          <CardHeader>
            <CardTitle>
              <h3>Ghế của bạn</h3>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {selectedSeat ? (
              <OrderDetails
                seat={selectedSeat}
                price={getSeatPrice(event, selectedSeat)}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Chọn một ghế trên sơ đồ.
              </p>
            )}
            <Button
              type="button"
              disabled={!selectedSeat}
              onClick={() => send("hold")}
            >
              Giữ ghế trong 2 phút
            </Button>
            {openBookings.map((booking) => (
              <Button
                key={booking.id}
                type="button"
                variant="outline"
                onClick={() => send("resume", { bookingId: booking.id })}
              >
                Tiếp tục đơn ghế {booking.seat}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function Checkout({ event, booking, seconds, send }) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainder = String(seconds % 60).padStart(2, "0");

  return (
    <section className="grid gap-4" aria-labelledby="ticket-checkout">
      <div className="grid gap-2">
        <h2
          id="ticket-checkout"
          className="text-xl font-semibold tracking-tight"
        >
          Xác nhận đơn
        </h2>
        <p className="font-medium">{event.name}</p>
        <EventDetails event={event} />
      </div>
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>
            <h3>Thông tin đơn</h3>
          </CardTitle>
          <CardDescription>Đơn này dùng thanh toán mô phỏng.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <OrderDetails seat={booking.seat} price={booking.price} />
          {seconds > 0 ? (
            <div className="rounded-lg border bg-muted/50 p-3">
              <p className="text-sm text-muted-foreground">
                Thời gian giữ ghế còn lại
              </p>
              <p role="timer" className="text-2xl font-semibold tabular-nums">
                {minutes}:{remainder}
              </p>
            </div>
          ) : (
            <Alert variant="destructive" role="alert">
              <AlertDescription>
                Lượt giữ ghế đã hết hạn. Quay lại sơ đồ để chọn ghế.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
        <CardFooter>
          {seconds > 0 ? (
            <Button type="button" onClick={() => send("confirm")}>
              Xác nhận thanh toán mô phỏng
            </Button>
          ) : (
            <Button type="button" onClick={() => send("seats")}>
              Quay lại sơ đồ ghế
            </Button>
          )}
        </CardFooter>
      </Card>
    </section>
  );
}

function TicketList({ bookings }) {
  const tickets = bookings
    .filter(({ ticketCode }) => ticketCode)
    .sort((first, second) =>
      second.ticketCode.localeCompare(first.ticketCode, undefined, {
        numeric: true,
      }),
    );

  return (
    <section className="grid gap-4" aria-labelledby="ticket-list">
      <h2 id="ticket-list" className="text-xl font-semibold tracking-tight">
        Vé của tôi
      </h2>
      {tickets.length === 0 ? (
        <EmptyState>Bạn chưa có vé.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {tickets.map((ticket) => {
            const event = events.find(({ id }) => id === ticket.eventId);
            return (
              <li key={ticket.id}>
                <Card>
                  <CardHeader>
                    <Badge variant="secondary">Đã xác nhận</Badge>
                    <CardTitle className="mt-2">
                      <h3>{event.name}</h3>
                    </CardTitle>
                    <CardDescription>Mã vé {ticket.ticketCode}</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    <EventDetails event={event} />
                    <OrderDetails seat={ticket.seat} price={ticket.price} />
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function TicketMasterPage() {
  const [state, dispatch] = useReducer(demoReducer, null, () =>
    createDemoState(Date.now()),
  );
  const screen = useRef(null);
  const { view, eventId, bookingId, bookings, now } = state;
  const event = events.find(({ id }) => id === eventId);
  const booking = bookings.find(({ id }) => id === bookingId);
  const seconds = booking
    ? Math.max(0, Math.ceil((booking.expiresAt - now) / 1000))
    : 0;
  const isCountingDown = view === "checkout" && seconds > 0;

  useEffect(() => {
    if (!isCountingDown) return;
    const interval = window.setInterval(
      () => dispatch({ type: "tick", now: Date.now() }),
      250,
    );
    return () => window.clearInterval(interval);
  }, [isCountingDown]);

  useEffect(() => {
    screen.current?.focus();
  }, [view]);

  function send(type, fields) {
    dispatch({ type, now: Date.now(), ...fields });
  }

  return (
    <>
      <PageHeading
        title="TicketMaster"
        description="Thực hành đặt vé sự kiện với dữ liệu mẫu."
        action={
          view !== "tickets" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => send("tickets")}
            >
              <Ticket data-icon="inline-start" aria-hidden="true" /> Vé của tôi
            </Button>
          )
        }
      />
      <div
        ref={screen}
        tabIndex={-1}
        className="grid min-w-0 gap-4 outline-none"
      >
        {view !== "events" && (
          <Button
            type="button"
            variant="ghost"
            className="w-fit"
            onClick={() => send(view === "checkout" ? "seats" : "events")}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            {view === "checkout" ? "Sơ đồ ghế" : "Sự kiện"}
          </Button>
        )}
        {view === "events" && (
          <EventCatalog onOpen={(id) => send("seats", { eventId: id })} />
        )}
        {view === "seats" && (
          <BookingScreen event={event} state={state} send={send} />
        )}
        {view === "checkout" && (
          <Checkout
            event={event}
            booking={booking}
            seconds={seconds}
            send={send}
          />
        )}
        {view === "tickets" && <TicketList bookings={bookings} />}
      </div>
      <details className="rounded-xl border bg-card p-4 text-sm">
        <summary className="w-fit cursor-pointer font-medium">
          Điều khiển bản mẫu
        </summary>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-auto max-w-full py-1.5 whitespace-normal"
            disabled={
              view !== "seats" ||
              !state.selectedSeat ||
              state.simulatedSeat === state.selectedSeat
            }
            onClick={() => send("compete")}
          >
            Giả lập người khác giữ ghế đã chọn
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!isCountingDown}
            onClick={() => send("expire")}
          >
            Cho lượt giữ hết hạn ngay
          </Button>
          <Button type="button" variant="outline" onClick={() => send("reset")}>
            Đặt lại dữ liệu mẫu
          </Button>
        </div>
        {view === "seats" && state.simulatedSeat && (
          <p role="status" className="mt-2 text-muted-foreground">
            Đã giả lập người khác giữ ghế {state.simulatedSeat}. Bấm giữ ghế để
            thử xử lý xung đột.
          </p>
        )}
      </details>
    </>
  );
}
