import { ApiError } from "@/lib/api.js";
import {
  addTickets,
  bookings,
  events,
  performers,
  tickets,
  venues,
} from "./mockData.js";

// These functions use sample data until the ticketing API is complete.
// Replace their bodies with authenticatedRequest calls; the pages only depend
// on the returned shapes and on ApiError.
const pageSize = 20;

export const ticketingKeys = (accountId) => ["ticketing", accountId];

export function ticketingError(error) {
  if (error.status === 401)
    return "Your session has expired. Sign in to continue.";
  if (error.status === 403)
    return "You do not have permission to manage ticketing.";
  return error.message || "The request failed.";
}

function respond(action) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        // Copy the result so the query cache never shares objects with the data.
        resolve(structuredClone(action()));
      } catch (error) {
        reject(error);
      }
    }, 250);
  });
}

function find(items, id, label) {
  const item = items.find((entry) => entry.id === id);
  if (!item)
    throw new ApiError(`This ${label} no longer exists.`, { status: 404 });
  return item;
}

function conflict(message) {
  return new ApiError(message, { status: 409 });
}

function nextId(items) {
  return Math.max(0, ...items.map(({ id }) => id)) + 1;
}

function remove(items, shouldRemove) {
  for (let index = items.length - 1; index >= 0; index--) {
    if (shouldRemove(items[index])) items.splice(index, 1);
  }
}

function toPage(items, page) {
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    totalCount: items.length,
    pageSize,
  };
}

function contains(text, search) {
  return text.toLowerCase().includes(search.trim().toLowerCase());
}

// "Expired" and "Held" are calculated when reading and are never stored.
function bookingStatus({ status, expiresAtUtc }) {
  return status === "Pending" && Date.parse(expiresAtUtc) <= Date.now()
    ? "Expired"
    : status;
}

function getHeldTicketIds() {
  return new Set(
    bookings
      .filter((booking) => bookingStatus(booking) === "Pending")
      .map(({ ticketId }) => ticketId),
  );
}

function ticketStatus(ticket, heldTicketIds) {
  return ticket.status === "Available" && heldTicketIds.has(ticket.id)
    ? "Held"
    : ticket.status;
}

export function getPerformers() {
  return respond(() => performers);
}

export function getVenues() {
  return respond(() =>
    venues.map((venue) => ({
      ...venue,
      seatCount: venue.rowCount * venue.seatsPerRow,
    })),
  );
}

export function getVenueById(venueId) {
  return respond(() => {
    const venue = find(venues, venueId, "venue");
    const seats = [];
    for (let rowIndex = 0; rowIndex < venue.rowCount; rowIndex++) {
      const row = String.fromCharCode(65 + rowIndex);
      for (let number = 1; number <= venue.seatsPerRow; number++) {
        seats.push({ id: seats.length + 1, row, number });
      }
    }
    return { ...venue, seatCount: seats.length, seats };
  });
}

export function createVenue(values) {
  return respond(() => {
    venues.push({ id: nextId(venues), ...values });
  });
}

export function updateVenue(venueId, { name, city, address }) {
  return respond(() => {
    Object.assign(find(venues, venueId, "venue"), { name, city, address });
  });
}

export function deleteVenue(venueId) {
  return respond(() => {
    find(venues, venueId, "venue");
    if (events.some((event) => event.venueId === venueId))
      throw conflict("This venue still has events. Delete its events first.");
    remove(venues, ({ id }) => id === venueId);
  });
}

export function getEvents() {
  return respond(() =>
    events.map((event) => {
      const eventTickets = tickets.filter(
        ({ eventId }) => eventId === event.id,
      );
      return {
        ...event,
        venueName: find(venues, event.venueId, "venue").name,
        performerName: find(performers, event.performerId, "performer").name,
        ticketCount: eventTickets.length,
        bookedCount: eventTickets.filter(({ status }) => status === "Booked")
          .length,
      };
    }),
  );
}

export function createEvent({ price, ...values }) {
  return respond(() => {
    find(venues, values.venueId, "venue");
    find(performers, values.performerId, "performer");
    const event = { id: nextId(events), ...values };
    events.push(event);
    addTickets(event, price);
  });
}

export function updateEvent(
  eventId,
  { performerId, name, description, category, startsAtUtc },
) {
  return respond(() => {
    const event = find(events, eventId, "event");
    find(performers, performerId, "performer");
    Object.assign(event, {
      performerId,
      name,
      description,
      category,
      startsAtUtc,
    });
  });
}

export function deleteEvent(eventId) {
  return respond(() => {
    find(events, eventId, "event");
    const ticketIds = new Set(
      tickets
        .filter((ticket) => ticket.eventId === eventId)
        .map(({ id }) => id),
    );
    if (bookings.some(({ ticketId }) => ticketIds.has(ticketId)))
      throw conflict("This event has bookings and cannot be deleted.");
    remove(tickets, ({ id }) => ticketIds.has(id));
    remove(events, ({ id }) => id === eventId);
  });
}

export function getTickets({ page, eventId, status, seat }) {
  return respond(() => {
    const heldTicketIds = getHeldTicketIds();
    const eventNames = new Map(events.map(({ id, name }) => [id, name]));
    const matches = tickets
      .map((ticket) => ({
        ...ticket,
        seat: ticket.row + ticket.number,
        status: ticketStatus(ticket, heldTicketIds),
        eventName: eventNames.get(ticket.eventId),
      }))
      .filter(
        (ticket) =>
          (!eventId || String(ticket.eventId) === eventId) &&
          (!status || ticket.status === status) &&
          (!seat || ticket.seat.toLowerCase() === seat.trim().toLowerCase()),
      );
    return toPage(matches, page);
  });
}

export function updateTicketPrice(ticketId, { price }) {
  return respond(() => {
    const ticket = find(tickets, ticketId, "ticket");
    if (ticketStatus(ticket, getHeldTicketIds()) !== "Available")
      throw conflict("This ticket is held or booked, so its price is locked.");
    ticket.price = price;
  });
}

export function getBookings({ page, eventId, status, search }) {
  return respond(() => {
    const ticketsById = new Map(tickets.map((ticket) => [ticket.id, ticket]));
    const eventNames = new Map(events.map(({ id, name }) => [id, name]));
    const matches = bookings
      .map((booking) => {
        const ticket = ticketsById.get(booking.ticketId);
        return {
          ...booking,
          status: bookingStatus(booking),
          eventId: ticket.eventId,
          eventName: eventNames.get(ticket.eventId),
          seat: ticket.row + ticket.number,
        };
      })
      .filter(
        (booking) =>
          (!eventId || String(booking.eventId) === eventId) &&
          (!status || booking.status === status) &&
          (!search ||
            contains(booking.id, search) ||
            contains(booking.userName, search)),
      )
      .sort((a, b) => b.createdAtUtc.localeCompare(a.createdAtUtc));
    return toPage(matches, page);
  });
}

export function cancelBooking(bookingId) {
  return respond(() => {
    const booking = find(bookings, bookingId, "booking");
    if (bookingStatus(booking) !== "Pending")
      throw conflict("This booking is no longer pending.");
    booking.status = "Cancelled";
  });
}
