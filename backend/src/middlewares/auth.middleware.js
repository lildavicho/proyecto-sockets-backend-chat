import { HttpError } from "../utils/http-error.js";
import { verifyToken } from "../utils/jwt.js";

export function requireAuth(req, _res, next) {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) throw new HttpError(401, "Falta el token de autenticación");
    req.userId = verifyToken(token).userId;
    next();
}
