import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email());
const password = z.string()
    .min(1)
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "La contraseña supera 72 bytes");

export const registerSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email,
    password: password.min(8, "La contraseña debe tener al menos 8 caracteres"),
});

export const loginSchema = z.union([
    z.object({ email, password }),
    z.object({ username: z.string().trim().toLowerCase().min(1).max(64), password }),
]);
