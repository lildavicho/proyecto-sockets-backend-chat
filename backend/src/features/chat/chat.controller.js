import { createConversation, listConversations } from "./conversation.service.js";
import { listMessages } from "./message.service.js";
import { conversationSchema, uuidSchema } from "./chat.schemas.js";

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

export function postMessage(sendMessage) {
    return async (req, res) => {
        const conversationId = uuidSchema.parse(req.params.id);
        const message = await sendMessage(req.userId, { conversationId, content: req.body?.content });
        res.status(201).json({ message });
    };
}
