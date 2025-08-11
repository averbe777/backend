import { z } from "zod";

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, "Ongeldige ObjectId");

export const createBookSchema = z.object({
  title: z.string().min(1).max(200),
  summary: z.string().max(2000).optional(),
  publishedYear: z.number().int().min(0).max(2100).optional(),
  isbn: z.string().min(10).max(20).optional(),
  pages: z.number().int().positive().optional(),
  author: objectId,
  genres: z.array(objectId).min(1, "Minstens 1 genre vereist"),
  isAvailable: z.boolean().optional(),
  coverImage: z.string().url().optional(),
  images: z.array(z.string().url()).optional(),
});

export const updateBookSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  summary: z.string().max(2000).optional(),
  publishedYear: z.number().int().min(0).max(2100).optional(),
  isbn: z.string().min(10).max(20).optional(),
  pages: z.number().int().positive().optional(),
  author: objectId.optional(),
  genres: z.array(objectId).min(1).optional(),
  isAvailable: z.boolean().optional(),
  coverImage: z.string().url().optional().nullable(),
  images: z.array(z.string().url()).optional(),
});

export type CreateBookDTO = z.infer<typeof createBookSchema>;
export type UpdateBookDTO = z.infer<typeof updateBookSchema>;
