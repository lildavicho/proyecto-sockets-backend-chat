import { ZodError } from "zod";
import { HttpError } from "../utils/http-error.js";

export const notFound = (_req, res) => res.status(404).json({ error: "Ruta no encontrada" });

export function errorHandler(error, _req, res, _next) {
    if (error instanceof ZodError) {
        const details = error.issues.map(({ path, message }) => ({ path: path.join("."), message }));
        return res.status(400).json({ error: "Datos inválidos", details });
    }
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
    if (error.type === "entity.parse.failed") return res.status(400).json({ error: "JSON inválido" });

    console.error(error);
    res.status(500).json({ error: "Error interno del servidor" });
}
