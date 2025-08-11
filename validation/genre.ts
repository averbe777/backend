    import { z } from "zod";

    export const createGenreSchema = z.object({
    name: z.string().min(1, "Naam is verplicht").max(100),
    description: z.string().max(500).optional(),
    });

    export const updateGenreSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    });

    export type CreateGenreDTO = z.infer<typeof createGenreSchema>;
    export type UpdateGenreDTO = z.infer<typeof updateGenreSchema>;