import { z } from "zod";
import { pageOf, request, toQueryString } from "@/lib/ticketing.js";

const eventPageSchema = pageOf(
  z.object({
    id: z.number().int(),
    name: z.string(),
    category: z.string(),
    startsAtUtc: z.iso.datetime(),
    venueName: z.string(),
    city: z.string(),
    performerName: z.string(),
    minPrice: z.number().nullable(),
  }),
);
const eventDetailSchema = z.object({
  event: z.object({
    id: z.number().int(),
    name: z.string(),
    description: z.string().nullable(),
    category: z.string(),
    startsAtUtc: z.iso.datetime(),
    venue: z.object({
      name: z.string(),
      city: z.string(),
      address: z.string(),
    }),
    performer: z.object({
      name: z.string(),
      description: z.string().nullable(),
    }),
  }),
});
const seatMapSchema = z.object({
  seats: z.array(
    z.object({
      ticketId: z.number().int(),
      row: z.string(),
      number: z.number().int(),
      price: z.number(),
      status: z.enum(["Available", "Held", "Sold"]),
    }),
  ),
});
const myBookingPageSchema = pageOf(
  z.object({
    id: z.uuid(),
    ticketId: z.number().int(),
    eventId: z.number().int(),
    eventName: z.string(),
    startsAtUtc: z.iso.datetime(),
    venueName: z.string(),
    seat: z.string(),
    amount: z.number(),
    status: z.string(),
    expiresAtUtc: z.iso.datetime(),
    paymentStatus: z
      .enum(["Pending", "Succeeded", "Failed", "RefundRequired"])
      .nullable(),
  }),
);
const reservationSchema = z.object({ bookingId: z.uuid() });

export function searchEvents(filters, { signal } = {}) {
  return request("Event/SearchEvents?" + toQueryString(filters), {
    signal,
    schema: eventPageSchema,
  });
}

export async function getEventById(eventId, { signal } = {}) {
  const { event } = await request("Event/GetEventById?eventId=" + eventId, {
    signal,
    schema: eventDetailSchema,
  });
  return event;
}

export async function getSeatMap(eventId, { signal } = {}) {
  const { seats } = await request("Event/GetSeatMap?eventId=" + eventId, {
    signal,
    schema: seatMapSchema,
  });
  return seats;
}

// The API has no endpoint for a single booking, so every page reads the
// newest bookings from this list. 100 is the largest page the API returns.
export function getMyBookings({ signal } = {}) {
  const query = toQueryString({ page: 1, pageSize: 100 });
  return request("Booking/GetMyBookings?" + query, {
    signal,
    schema: myBookingPageSchema,
  });
}

export function reserveTicket(ticketId) {
  return request("Booking/ReserveTicket", {
    method: "POST",
    body: { ticketId },
    schema: reservationSchema,
  });
}

export function payBooking({ bookingId, paymentToken }) {
  return request("Booking/PayBooking", {
    method: "POST",
    body: { bookingId, paymentToken },
  });
}

export function cancelBooking(bookingId) {
  return request("Booking/CancelBooking", {
    method: "POST",
    body: { bookingId },
  });
}
