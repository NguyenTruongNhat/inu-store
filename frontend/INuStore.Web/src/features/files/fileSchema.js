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

const signedUrlSchema = z
  .string()
  .url()
  .refine(
    (value) => value.startsWith("http://") || value.startsWith("https://"),
    "The API returned an unsupported URL.",
  );
const expirySchema = z.string().datetime({ offset: true });
export const presignedUploadSchema = z.object({
  fileId: fileIdSchema,
  url: signedUrlSchema,
  expiresAtUtc: expirySchema,
  headers: z.record(z.string(), z.string()),
});
export const presignedDownloadSchema = z.object({
  url: signedUrlSchema,
  expiresAtUtc: expirySchema,
});
export const presignedFileSchema = z.object({
  fileName: z
    .string()
    .min(1)
    .max(255)
    .refine(
      (name) =>
        name.trim().length > 0 &&
        name !== "." &&
        name !== ".." &&
        !Array.from(name).some(
          (character) =>
            character.charCodeAt(0) < 32 ||
            (character.charCodeAt(0) >= 127 &&
              character.charCodeAt(0) <= 159) ||
            character === "/" ||
            character === "\\",
        ),
      "Use a file name without directory separators or control characters.",
    ),
  contentType: z
    .string()
    .min(1)
    .max(127)
    .regex(
      /^[a-zA-Z0-9][a-zA-Z0-9!#$&^_.+-]*\/[a-zA-Z0-9][a-zA-Z0-9!#$&^_.+-]*$/,
      "The file has an invalid content type.",
    ),
});

export const multipartSessionSchema = z.object({
  id: fileIdSchema,
  partSize: z.number().int().positive(),
  partCount: z.number().int().min(1).max(128),
  expiresAtUtc: expirySchema,
});
export const multipartPartSchema = presignedDownloadSchema;
