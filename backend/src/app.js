import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { errorHandler, notFound } from "./http/error.middleware.js";
import authRoutes from "./features/auth/auth.routes.js";
import { createChatRouter } from "./features/chat/chat.routes.js";
import userRoutes from "./features/users/users.routes.js";

export function createApp({ sendMessage }) {
    const app = express();
    app.use(cors({ origin: env.CLIENT_ORIGIN }));
    app.use(express.json({ limit: "100kb" }));

    app.get("/api/health", async (_req, res) => {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ status: "ok" });
    });

    app.use("/api/auth", authRoutes);
    app.use("/api/users", userRoutes);
    app.use("/api/conversations", createChatRouter(sendMessage));
    app.use(notFound);
    app.use(errorHandler);
    return app;
}
