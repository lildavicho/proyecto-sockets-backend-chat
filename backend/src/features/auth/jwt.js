import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { HttpError } from "../../http/http-error.js";
import { localLoginEnabled } from "./local-account.js";

export const createToken = (userId, local) =>
    jwt.sign(local ? { local: true } : {}, env.JWT_SECRET, { algorithm: "HS256", subject: userId, expiresIn: "8h" });

export function verifyToken(token) {
    try {
        const { sub, exp, local } = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
        if (typeof sub !== "string" || typeof exp !== "number" || (local && !localLoginEnabled)) {
            throw new Error("Sesión inválida");
        }
        return { userId: sub, exp };
    } catch {
        throw new HttpError(401, "Token invÃ¡lido o expirado");
    }
}
