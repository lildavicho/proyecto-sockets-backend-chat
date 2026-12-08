import bcrypt from "bcryptjs";
import { env } from "../src/config/env.js";
import { prisma } from "../src/config/prisma.js";
import { localAccount, localLoginEnabled } from "../src/features/auth/local-account.js";

const password = process.env.LOCAL_ACCOUNT_PASSWORD;
const loopback = ["localhost", "127.0.0.1", "[::1]"];
const previousEmail = process.argv[2]?.trim().toLowerCase();

try {
    if (!localLoginEnabled || !loopback.includes(new URL(env.DATABASE_URL).hostname)) {
        throw new Error("La cuenta local requiere desarrollo, LOCAL_DEV_LOGIN y PostgreSQL local.");
    }
    if (!password || Buffer.byteLength(password, "utf8") > 72) {
        throw new Error("Define LOCAL_ACCOUNT_PASSWORD con un máximo de 72 bytes.");
    }

    const data = { name: localAccount.name, email: localAccount.email, password: await bcrypt.hash(password, 10) };
    await prisma.$transaction(async (db) => {
        const [previous, current] = await Promise.all([
            previousEmail ? db.user.findUnique({ where: { email: previousEmail }, select: { id: true } }) : null,
            db.user.findUnique({ where: { email: localAccount.email }, select: { id: true } }),
        ]);
        if (previous && current && previous.id !== current.id) {
            throw new Error("Ambas cuentas existen. Indica cuál cuenta deseas conservar antes de continuar.");
        }
        const id = previous?.id || current?.id;
        if (id) await db.user.update({ where: { id }, data });
        else await db.user.create({ data });
    });
    console.log("Cuenta local configurada.");
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}
