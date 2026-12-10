import { z } from "zod";

export const loginSchema = z.object({
  userName: z.string().trim().min(1, "Enter a username."),
  password: z
    .string()
    .refine((value) => value.trim().length > 0, "Enter a password."),
});
