import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { publicUserSelect } from "../utils/public-user.js";
import { uuidSchema } from "../validators/schemas.js";

const conversationInclude = {
    members: { include: { user: { select: publicUserSelect } } },
};

function toConversation(conversation) {
    return {
        id: conversation.id,
        title: conversation.title,
        createdAt: conversation.createdAt,
        members: conversation.members.map((member) => member.user),
    };
}

export async function createConversation(userId, { title, memberIds }) {
    const ids = [...new Set([userId, ...memberIds])];
    if (ids.length < 2) {
        throw new HttpError(400, "La conversación requiere al menos dos usuarios distintos");
    }

    const count = await prisma.user.count({ where: { id: { in: ids } } });
    if (count !== ids.length) throw new HttpError(400, "Alguno de los usuarios no existe");

    const conversation = await prisma.conversation.create({
        data: {
            title,
            members: { create: ids.map((id) => ({ userId: id })) },
        },
        include: conversationInclude,
    });
    return toConversation(conversation);
}

export async function listConversations(userId) {
    const conversations = await prisma.conversation.findMany({
        where: { members: { some: { userId } } },
        include: conversationInclude,
        orderBy: { createdAt: "desc" },
    });
    return conversations.map(toConversation);
}

export async function requireMembership(userId, conversationId) {
    uuidSchema.parse(conversationId);
    const member = await prisma.conversationMember.findUnique({
        where: {
            userId_conversationId: { userId, conversationId },
        },
    });
    if (!member) {
        throw new HttpError(403, "No perteneces a esta conversación");
    }
}

export async function getMemberIds(conversationId) {
    const members = await prisma.conversationMember.findMany({
        where: { conversationId },
        select: { userId: true },
    });
    return members.map((member) => member.userId);
}
