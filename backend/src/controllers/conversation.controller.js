import { createConversation, listConversations } from "../services/conversation.service.js";
import { createMessage, listMessages } from "../services/message.service.js";
import { broadcastMessage } from "../sockets/chat.socket.js";
import { conversationSchema, uuidSchema } from "../validators/schemas.js";

export async function create(req, res) {
    const data = conversationSchema.parse(req.body);
    res.status(201).json({ conversation: await createConversation(req.userId, data) });
}

export async function list(req, res) {
    res.json({ conversations: await listConversations(req.userId) });
}

export async function getMessages(req, res) {
    const id = uuidSchema.parse(req.params.id);
    res.json(await listMessages(req.userId, id, req.query));
}

export async function postMessage(req, res) {
    const conversationId = uuidSchema.parse(req.params.id);
    const message = await createMessage(req.userId, { conversationId, content: req.body?.content });
    await broadcastMessage(req.app.get("io"), message).catch((e) => console.error("Falló la emisión", e));
    res.status(201).json({ message });
}
