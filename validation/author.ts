import { z } from "zod";

export const createAuthorSchema = z.object({
  name: z.string().min(1, "Naam is verplicht").max(120),
  bio: z.string().max(2000).optional(),
  dateOfBirth: z.coerce.date().optional(),
  website: z.string().url().max(200).optional(),
});

export const updateAuthorSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  bio: z.string().max(2000).optional(),
  dateOfBirth: z.coerce.date().optional().nullable(),
  website: z.string().url().max(200).optional().nullable(),
});

export type CreateAuthorDTO = z.infer<typeof createAuthorSchema>;
export type UpdateAuthorDTO = z.infer<typeof updateAuthorSchema>;