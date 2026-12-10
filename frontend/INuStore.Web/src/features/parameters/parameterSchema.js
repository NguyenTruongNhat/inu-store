import { z } from "zod";

const keySchema = z
  .string()
  .trim()
  .min(1, "Enter a parameter key.")
  .max(256, "Key must not exceed 256 characters.");
export const parameterSearchSchema = z.object({ key: keySchema });
export const parameterSchema = z.object({ key: keySchema, value: z.string() });
