import { z } from "zod";

export const uuidSchema = z.uuid();

export const conversationSchema = z.object({
    title: z.string().trim().min(1).max(100).optional(),
    memberIds: z.array(uuidSchema).min(1),
});

export const messageSchema = z.object({
    conversationId: uuidSchema,
    content: z.string().trim().min(1).max(4000),
});

export const paginationSchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(30),
    before: uuidSchema.optional(),
});
