import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { createToken } from "../utils/jwt.js";
import { publicUserSelect } from "../utils/public-user.js";

const session = (user) => ({ user, token: createToken(user.id) });

export async function registerUser({ name, email, password }) {
    try {
        const user = await prisma.user.create({
            data: { name, email, password: await bcrypt.hash(password, 10) },
            select: publicUserSelect,
        });
        return session(user);
    } catch (error) {
        if (error.code === "P2002") throw new HttpError(409, "El correo ya está registrado");
        throw error;
    }
}

export async function loginUser({ email, password }) {
    const found = await prisma.user.findUnique({ where: { email } });
    if (!found || !(await bcrypt.compare(password, found.password))) {
        throw new HttpError(401, "Credenciales inválidas");
    }
    const { id, name } = found;
    return session({ id, name, email });
}
