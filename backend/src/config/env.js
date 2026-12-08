import "dotenv/config";
import { z } from "zod";

const schema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    LOCAL_DEV_LOGIN: z.stringbool().default(false),
    PORT: z.coerce.number().int().min(1).max(65535).default(3100),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(32),
    CLIENT_ORIGIN: z.string().url(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
    console.error("Configuración de entorno inválida:");
    for (const issue of parsed.error.issues) {
        console.error(` - ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
}

export const env = parsed.data;
