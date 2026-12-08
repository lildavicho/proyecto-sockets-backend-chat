import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma.js";
import { HttpError } from "../../http/http-error.js";
import { publicUserSelect } from "../users/public-user.js";
import { createToken } from "./jwt.js";
import { localAccount, localLoginEnabled } from "./local-account.js";

const session = (user) => ({ user, token: createToken(user.id, user.email === localAccount.email) });
const invalidCredentials = () => new HttpError(401, "Credenciales inválidas");

export async function registerUser({ name, email, password }) {
    if (email === localAccount.email) {
        throw new HttpError(409, "El correo está reservado");
    }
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

export async function loginUser({ email, username, password }) {
    if (username && (!localLoginEnabled || username !== localAccount.username)) {
        throw invalidCredentials();
    }
    const address = username ? localAccount.email : email;
    if (address === localAccount.email && !localLoginEnabled) throw invalidCredentials();

    const user = await prisma.user.findUnique({
        where: { email: address },
        select: { ...publicUserSelect, password: true },
    });
    if (!user || !(await bcrypt.compare(password, user.password))) throw invalidCredentials();
    return session({ id: user.id, name: user.name, email: user.email });
}
