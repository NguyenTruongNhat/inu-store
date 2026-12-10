import { z } from "zod";

export const fileIdSchema = z
  .string()
  .trim()
  .uuid("Enter a valid file UUID.")
  .refine(
    (id) => id !== "00000000-0000-0000-0000-000000000000",
    "Enter a non-empty file UUID.",
  );
export const uploadedFileSchema = z.object({
  id: fileIdSchema,
  originalFileName: z.string(),
  contentType: z.string(),
  size: z.number().int().nonnegative(),
  storageProvider: z.string(),
});
