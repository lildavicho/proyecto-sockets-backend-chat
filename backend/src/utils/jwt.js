import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { HttpError } from "./http-error.js";

export const createToken = (userId) =>
    jwt.sign({}, env.JWT_SECRET, { algorithm: "HS256", subject: userId, expiresIn: "8h" });

export function verifyToken(token) {
    try {
        const { sub, exp } = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
        return { userId: sub, exp };
    } catch {
        throw new HttpError(401, "Token inválido o expirado");
    }
}
