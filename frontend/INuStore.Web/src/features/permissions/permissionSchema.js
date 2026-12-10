import { z } from "zod";

export const permissionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(256, "Name must not exceed 256 characters."),
  description: z.string(),
});
