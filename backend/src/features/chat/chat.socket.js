import { prisma } from "../../config/prisma.js";
import { getMemberIds, requireMembership } from "./conversation.service.js";
import { HttpError } from "../../http/http-error.js";
import { verifyToken } from "../auth/jwt.js";
import { uuidSchema } from "./chat.schemas.js";

const room = (userId) => `user:${userId}`;

async function emitToMembers(io, conversationId, event, payload, exceptId) {
    const memberIds = await getMemberIds(conversationId);
    const rooms = memberIds.filter((id) => id !== exceptId).map(room);
    if (rooms.length) io.to(rooms).emit(event, payload);
}

export const broadcastMessage = (io, message) =>
    emitToMembers(io, message.conversationId, "message:new", message);

async function authenticate(socket, next) {
    try {
        const { userId, exp } = verifyToken(socket.handshake.auth?.token);
        const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
        if (!user) throw new Error();
        Object.assign(socket.data, { userId, exp });
        next();
    } catch {
        next(new Error("Autenticación inválida"));
    }
}

export function configureChatSocket(io, sendMessage) {
    io.use(authenticate);

    io.on("connection", (socket) => {
        const { userId, exp } = socket.data;
        const typingIn = new Set();
        const expired = () => Date.now() >= exp * 1000;
        const timer = setTimeout(() => socket.disconnect(true), exp * 1000 - Date.now());

        socket.join(room(userId));

        socket.on("message:send", async (data, callback) => {
            const reply = typeof callback === "function" ? callback : () => {};
            if (expired()) {
                reply({ ok: false, error: "Sesión expirada" });
                return socket.disconnect(true);
            }
            try {
                const message = await sendMessage(userId, data);
                reply({ ok: true, message });
            } catch (error) {
                const forbidden = error instanceof HttpError && error.status === 403;
                reply({ ok: false, error: forbidden ? error.message : "No se pudo enviar el mensaje" });
            }
        });

        for (const event of ["typing:start", "typing:stop"]) {
            socket.on(event, async (data) => {
                if (expired()) return socket.disconnect(true);
                try {
                    const conversationId = uuidSchema.parse(data?.conversationId);
                    await requireMembership(userId, conversationId);
                    typingIn[event === "typing:start" ? "add" : "delete"](conversationId);
                    await emitToMembers(io, conversationId, event, { conversationId, userId }, userId);
                } catch {
                    // entrada inválida o ajena: se ignora
                }
            });
        }

        socket.on("disconnect", () => {
            clearTimeout(timer);
            for (const conversationId of typingIn) {
                emitToMembers(io, conversationId, "typing:stop", { conversationId, userId }, userId)
                    .catch(console.error);
            }
        });
    });
}
