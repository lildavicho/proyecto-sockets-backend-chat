import { loginUser, registerUser } from "./auth.service.js";
import { loginSchema, registerSchema } from "./auth.schemas.js";

export async function register(req, res) {
    const data = registerSchema.parse(req.body);
    res.status(201).json(await registerUser(data));
}

export async function login(req, res) {
    const data = loginSchema.parse(req.body);
    res.status(200).json(await loginUser(data));
}
