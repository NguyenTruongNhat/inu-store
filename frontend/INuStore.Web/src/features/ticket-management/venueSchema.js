import { z } from "zod";

function requiredText(label, maxLength) {
  return z
    .string()
    .trim()
    .min(1, `Enter ${label}.`)
    .max(maxLength, `Must not exceed ${maxLength} characters.`);
}

function wholeNumber(max) {
  const message = `Enter a whole number from 1 to ${max}.`;
  return z
    .string()
    .trim()
    .regex(/^\d+$/, message)
    .transform(Number)
    .pipe(z.number().min(1, message).max(max, message));
}

export const updateVenueSchema = z.object({
  name: requiredText("a venue name", 256),
  city: requiredText("a city", 100),
  address: requiredText("an address", 500),
});
export const createVenueSchema = updateVenueSchema.extend({
  rowCount: wholeNumber(26),
  seatsPerRow: wholeNumber(50),
});
