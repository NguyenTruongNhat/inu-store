import { z } from "zod";

export const passwordHint = "Use 8–72 ASCII letters or digits.";

export const registerSchema = z.object({
  userName: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z0-9._-]{3,50}$/,
      "Use 3–50 ASCII letters, digits, periods, underscores, or hyphens.",
    ),
  email: z
    .string()
    .trim()
    .max(254, "Use an email address of up to 254 characters.")
    .pipe(
      z.email({
        pattern: z.regexes.html5Email,
        error: "Enter a valid email address.",
      }),
    ),
  password: z.string().regex(/^[A-Za-z0-9]{8,72}$/, passwordHint),
});
