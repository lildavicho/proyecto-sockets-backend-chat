import { Router } from "express";
import {
    create,
    getMessages,
    list,
    postMessage,
} from "../controllers/conversation.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.post("/", create);
router.get("/", list);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", postMessage);

export default router;
