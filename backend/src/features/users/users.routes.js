import { Router } from "express";
import { getUsers } from "./users.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";

const router = Router();

router.get("/", requireAuth, getUsers);

export default router;
