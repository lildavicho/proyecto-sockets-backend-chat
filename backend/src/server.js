import { createServer } from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { localLoginEnabled } from "./features/auth/local-account.js";
import { broadcastMessage, configureChatSocket } from "./features/chat/chat.socket.js";
import { createMessageSender } from "./features/chat/send-message.js";

const io = new Server({
    cors: { origin: env.CLIENT_ORIGIN },
    maxHttpBufferSize: 100_000,
});
const sendMessage = createMessageSender(message => broadcastMessage(io, message));
const httpServer = createServer(createApp({ sendMessage }));
io.attach(httpServer);
configureChatSocket(io, sendMessage);

await prisma.$connect();
httpServer.listen({
    port: env.PORT,
    host: localLoginEnabled ? "127.0.0.1" : undefined,
}, () => console.log(`Servidor iniciado en el puerto ${env.PORT}`));
