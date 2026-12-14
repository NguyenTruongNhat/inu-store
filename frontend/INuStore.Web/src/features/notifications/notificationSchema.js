import { z } from "zod";

export const notificationBodySchema = z.object({
  body: z.string().refine((value) => value.trim().length > 0, {
    message: "Enter a notification body.",
  }),
});
