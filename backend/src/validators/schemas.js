import { z } from "zod";

const password = z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "La contraseña supera 72 bytes");

export const uuidSchema = z.uuid();

export const registerSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    password,
});

export const loginSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email()),
    password: z.string().min(1),
});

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
