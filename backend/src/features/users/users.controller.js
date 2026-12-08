import { z } from "zod";
import { listUsers } from "./users.service.js";

const directoryQuery = z.object({ q: z.string().trim().max(254).default("") });

export async function getUsers(req, res) {
    const { q } = directoryQuery.parse(req.query);
    res.json({ users: await listUsers(req.userId, q) });
}
