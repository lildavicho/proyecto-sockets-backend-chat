import { listUsers } from "../services/user.service.js";

export async function getUsers(req, res) {
    res.json({ users: await listUsers(req.userId) });
}
