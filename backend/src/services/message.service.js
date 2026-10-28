import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { publicUserSelect } from "../utils/public-user.js";
import { messageSchema, paginationSchema } from "../validators/schemas.js";
import { requireMembership } from "./conversation.service.js";

const messageInclude = { user: { select: publicUserSelect } };

function toMessage(message) {
    return {
        id: message.id,
        conversationId: message.conversationId,
        content: message.content,
        createdAt: message.createdAt,
        sender: message.user,
    };
}

export async function createMessage(userId, input) {
    const { conversationId, content } = messageSchema.parse(input);
    await requireMembership(userId, conversationId);

    const message = await prisma.message.create({
        data: { content, conversationId, userId },
        include: messageInclude,
    });
    return toMessage(message);
}

export async function listMessages(userId, conversationId, query) {
    await requireMembership(userId, conversationId);
    const { limit, before } = paginationSchema.parse(query);

    let cursorFilter = {};
    if (before) {
        const cursor = await prisma.message.findUnique({ where: { id: before } });
        if (!cursor || cursor.conversationId !== conversationId) {
            throw new HttpError(400, "Cursor inválido");
        }
        cursorFilter = {
            OR: [
                { createdAt: { lt: cursor.createdAt } },
                { createdAt: cursor.createdAt, id: { lt: cursor.id } },
            ],
        };
    }

    const rows = await prisma.message.findMany({
        where: { conversationId, ...cursorFilter },
        include: messageInclude,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? page[page.length - 1].id : null;

    return { messages: page.reverse().map(toMessage), nextCursor };
}
