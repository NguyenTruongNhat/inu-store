import { z } from "zod";
import { pageOf, request, toQueryString } from "@/lib/ticketing.js";

const venueSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  city: z.string(),
  address: z.string(),
  seatCount: z.number().int().nonnegative(),
});
const seatSchema = z.object({
  id: z.number().int(),
  row: z.string(),
  number: z.number().int(),
});
const venueListSchema = z.object({ venues: z.array(venueSchema) });
const venueDetailSchema = z.object({
  venue: venueSchema.extend({ seats: z.array(seatSchema) }),
});
const performerListSchema = z.object({
  performers: z.array(z.object({ id: z.number().int(), name: z.string() })),
});
const eventListSchema = z.object({
  events: z.array(
    z.object({
      id: z.number().int(),
      venueId: z.number().int(),
      venueName: z.string(),
      performerId: z.number().int(),
      performerName: z.string(),
      name: z.string(),
      description: z.string().nullable(),
      category: z.string(),
      startsAtUtc: z.iso.datetime(),
      ticketCount: z.number().int().nonnegative(),
      bookedCount: z.number().int().nonnegative(),
    }),
  ),
});
const ticketPageSchema = pageOf(
  z.object({
    id: z.number().int(),
    eventId: z.number().int(),
    eventName: z.string(),
    seat: z.string(),
    price: z.number(),
    status: z.string(),
  }),
);
const bookingPageSchema = pageOf(
  z.object({
    id: z.uuid(),
    userName: z.string(),
    eventId: z.number().int(),
    eventName: z.string(),
    seat: z.string(),
    amount: z.number(),
    status: z.string(),
    createdAtUtc: z.iso.datetime().nullable(),
    expiresAtUtc: z.iso.datetime(),
  }),
);

export async function getPerformers({ signal } = {}) {
  const { performers } = await request("Performer/GetAllPerformers", {
    signal,
    schema: performerListSchema,
  });
  return performers;
}

export async function getVenues({ signal } = {}) {
  const { venues } = await request("Venue/GetAllVenues", {
    signal,
    schema: venueListSchema,
  });
  return venues;
}

export async function getVenueById(venueId, { signal } = {}) {
  const { venue } = await request("Venue/GetVenueById?venueId=" + venueId, {
    signal,
    schema: venueDetailSchema,
  });
  return venue;
}

export function createVenue(values) {
  return request("Venue/CreateVenue", { method: "POST", body: values });
}

export function updateVenue(venueId, values) {
  return request("Venue/UpdateVenue", {
    method: "PUT",
    body: { ...values, venueId },
  });
}

export function deleteVenue(venueId) {
  return request("Venue/DeleteVenue", { method: "DELETE", body: { venueId } });
}

export async function getEvents({ signal } = {}) {
  const { events } = await request("Event/GetAllEvents", {
    signal,
    schema: eventListSchema,
  });
  return events;
}

export function createEvent(values) {
  return request("Event/CreateEvent", { method: "POST", body: values });
}

export function updateEvent(eventId, values) {
  return request("Event/UpdateEvent", {
    method: "PUT",
    body: { ...values, eventId },
  });
}

export function deleteEvent(eventId) {
  return request("Event/DeleteEvent", { method: "DELETE", body: { eventId } });
}

export function getTickets(filters, { signal } = {}) {
  return request("Ticket/GetTickets?" + toQueryString(filters), {
    signal,
    schema: ticketPageSchema,
  });
}

export function updateTicketPrice(ticketId, { price }) {
  return request("Ticket/UpdateTicketPrice", {
    method: "PUT",
    body: { ticketId, price },
  });
}

export function getBookings(filters, { signal } = {}) {
  return request("Booking/GetBookings?" + toQueryString(filters), {
    signal,
    schema: bookingPageSchema,
  });
}

export function cancelBooking(bookingId) {
  return request("Booking/CancelBookingAsAdmin", {
    method: "PUT",
    body: { bookingId },
  });
}
