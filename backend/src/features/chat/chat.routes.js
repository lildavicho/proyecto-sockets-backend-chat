import { Router } from "express";
import { create, getMessages, list, postMessage } from "./chat.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";

export function createChatRouter(sendMessage) {
    const router = Router();
    router.use(requireAuth);
    router.post("/", create);
    router.get("/", list);
    router.get("/:id/messages", getMessages);
    router.post("/:id/messages", postMessage(sendMessage));
    return router;
}
