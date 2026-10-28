import { loginUser, registerUser } from "../services/auth.service.js";
import { loginSchema, registerSchema } from "../validators/schemas.js";

export async function register(req, res) {
    const data = registerSchema.parse(req.body);
    res.status(201).json(await registerUser(data));
}

export async function login(req, res) {
    const data = loginSchema.parse(req.body);
    res.status(200).json(await loginUser(data));
}
