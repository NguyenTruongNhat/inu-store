import { z } from "zod";
import { priceSchema } from "./ticketSchema.js";

export const eventCategories = [
  "Music",
  "Theatre",
  "Sports",
  "Comedy",
  "Other",
];

function selectedId(message) {
  return z.string().min(1, message).transform(Number);
}

// Formats a UTC timestamp for a datetime-local input, in the browser time zone.
export function toLocalInput(timestamp) {
  const date = new Date(timestamp);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function createEventSchema(event) {
  const originalStart = event && toLocalInput(event.startsAtUtc);
  const fields = {
    performerId: selectedId("Choose a performer."),
    name: z
      .string()
      .trim()
      .min(1, "Enter an event name.")
      .max(256, "Must not exceed 256 characters."),
    description: z
      .string()
      .max(2000, "Must not exceed 2000 characters.")
      .transform((value) => value || null),
    category: z.enum(eventCategories, "Choose a category."),
    startsAtUtc: z
      .string()
      .min(1, "Choose a start time.")
      // An event that has already started can still be edited.
      .refine(
        (value) => value === originalStart || Date.parse(value) > Date.now(),
        "Start time must be in the future.",
      )
      .transform((value) =>
        value === originalStart
          ? event.startsAtUtc
          : new Date(value).toISOString(),
      ),
  };
  if (event) return z.object(fields);
  return z.object({
    ...fields,
    venueId: selectedId("Choose a venue."),
    price: priceSchema,
  });
}
