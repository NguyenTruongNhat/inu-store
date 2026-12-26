import {
  events,
  getSeatPrice,
  initiallySoldSeats,
  seatRows,
} from "./mockData.js";

const holdDurationMs = 120_000;

export function createDemoState(now) {
  return {
    view: "events",
    eventId: null,
    selectedSeat: null,
    seats: {},
    bookings: [],
    bookingId: null,
    otherHolds: Object.fromEntries(
      events.map(({ id }) => [`${id}:B10`, now + holdDurationMs]),
    ),
    simulatedSeat: null,
    conflictSeat: null,
    now,
  };
}

function seatStatus(state, eventId, seat, now) {
  if (initiallySoldSeats.includes(seat)) return "sold";
  const bookings = state.bookings.filter(
    (booking) => booking.eventId === eventId && booking.seat === seat,
  );
  if (bookings.some((booking) => booking.ticketCode)) return "sold";
  if (
    state.otherHolds[`${eventId}:${seat}`] > now ||
    bookings.some((booking) => booking.expiresAt > now)
  ) {
    return "held";
  }
  return "available";
}

function openSeatMap(state, eventId, now, conflictSeat = null) {
  const seats = Object.fromEntries(
    seatRows.flatMap(({ seats }) =>
      seats.map((seat) => [seat, seatStatus(state, eventId, seat, now)]),
    ),
  );
  return {
    ...state,
    view: "seats",
    eventId,
    seats,
    selectedSeat: null,
    simulatedSeat: null,
    conflictSeat,
    now,
  };
}

function holdSeat(state, now) {
  const { eventId, selectedSeat } = state;
  if (state.view !== "seats" || !selectedSeat) return state;
  if (seatStatus(state, eventId, selectedSeat, now) !== "available") {
    return openSeatMap(state, eventId, now, selectedSeat);
  }
  const event = events.find(({ id }) => id === eventId);
  const booking = {
    id: state.bookings.length + 1,
    eventId,
    seat: selectedSeat,
    price: getSeatPrice(event, selectedSeat),
    expiresAt: now + holdDurationMs,
  };
  return {
    ...state,
    view: "checkout",
    bookingId: booking.id,
    bookings: [...state.bookings, booking],
    simulatedSeat: null,
    now,
  };
}

function confirmBooking(state, now) {
  if (state.view !== "checkout") return state;
  const booking = state.bookings.find(({ id }) => id === state.bookingId);
  if (!booking || booking.expiresAt <= now) return { ...state, now };
  const ticketCount = state.bookings.filter(
    ({ ticketCode }) => ticketCode,
  ).length;
  const ticketCode = `INU-${String(ticketCount + 1).padStart(4, "0")}`;
  return {
    ...state,
    view: "tickets",
    bookings: state.bookings.map((item) =>
      item.id === booking.id && !item.ticketCode
        ? { ...item, ticketCode }
        : item,
    ),
    now,
  };
}

export function demoReducer(state, action) {
  const { now } = action;
  switch (action.type) {
    case "events":
    case "tickets":
      return { ...state, view: action.type };
    case "seats":
      return openSeatMap(state, action.eventId ?? state.eventId, now);
    case "select":
      if (state.seats[action.seat] !== "available") return state;
      return {
        ...state,
        selectedSeat: state.selectedSeat === action.seat ? null : action.seat,
        conflictSeat: null,
      };
    case "compete": {
      const seat = state.selectedSeat;
      if (state.view !== "seats" || !seat) return state;
      return {
        ...state,
        simulatedSeat: seat,
        otherHolds: {
          ...state.otherHolds,
          [`${state.eventId}:${seat}`]: now + holdDurationMs,
        },
      };
    }
    case "hold":
      return holdSeat(state, now);
    case "resume": {
      const booking = state.bookings.find(({ id }) => id === action.bookingId);
      if (!booking || booking.ticketCode) return state;
      if (booking.expiresAt <= now)
        return openSeatMap(state, booking.eventId, now);
      return { ...state, view: "checkout", bookingId: booking.id, now };
    }
    case "tick":
      return { ...state, now };
    case "expire":
      if (state.view !== "checkout") return state;
      return {
        ...state,
        bookings: state.bookings.map((booking) =>
          booking.id === state.bookingId
            ? { ...booking, expiresAt: Math.min(booking.expiresAt, now) }
            : booking,
        ),
        now,
      };
    case "confirm":
      return confirmBooking(state, now);
    case "reset":
      return createDemoState(now);
    default:
      return state;
  }
}
