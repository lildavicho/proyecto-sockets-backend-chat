import { HttpError } from "../../http/http-error.js";
import { verifyToken } from "./jwt.js";

export function requireAuth(req, _res, next) {
    const token = (req.headers.authorization ?? "").match(/^Bearer +([^\s]+)$/i)?.[1];
    if (!token) throw new HttpError(401, "Falta el token de autenticación");
    req.userId = verifyToken(token).userId;
    next();
}
