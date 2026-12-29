import { z } from "zod";

export const priceSchema = z
  .string()
  .trim()
  .regex(
    /^\d{1,12}(\.\d{1,2})?$/,
    "Enter a price with up to 12 digits and 2 decimal places.",
  )
  .transform(Number)
  .pipe(z.number().positive("Price must be greater than 0."));

export const ticketPriceSchema = z.object({ price: priceSchema });
