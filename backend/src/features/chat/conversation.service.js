import { prisma } from "../../config/prisma.js";
import { HttpError } from "../../http/http-error.js";
import { publicUserSelect } from "../users/public-user.js";
import { uuidSchema } from "./chat.schemas.js";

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

async function requireVisibleParticipants(db, ids) {
    const count = await db.user.count({
        where: { id: { in: ids }, directoryHiddenAt: null },
    });
    if (count !== ids.length) throw new HttpError(400, "Alguno de los participantes no está disponible");
}

function insertConversation(db, ids, title) {
    return db.conversation.create({
        data: { title, members: { create: ids.map((id) => ({ userId: id })) } },
        include: conversationInclude,
    });
}

async function findOrCreateDirectConversation(ids) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            return await prisma.$transaction(async (db) => {
                await requireVisibleParticipants(db, ids);
                const existing = await db.conversation.findFirst({
                    where: {
                        title: null,
                        members: { every: { userId: { in: ids } } },
                        AND: ids.map(userId => ({ members: { some: { userId } } })),
                    },
                    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
                    include: conversationInclude,
                });
                return existing || insertConversation(db, ids);
            }, { isolationLevel: "Serializable" });
        } catch (error) {
            const writeConflict = error.code === "P2034" || error.cause?.kind === "TransactionWriteConflict";
            if (!writeConflict) throw error;
        }
    }
    throw new HttpError(503, "La conversación se está creando. Inténtalo de nuevo.");
}

export async function createConversation(userId, { title, memberIds }) {
    const ids = [...new Set([userId, ...memberIds])];
    if (ids.length < 2) throw new HttpError(400, "La conversación requiere al menos dos usuarios distintos");

    if (!title && ids.length === 2) {
        return toConversation(await findOrCreateDirectConversation(ids));
    }

    await requireVisibleParticipants(prisma, ids);
    const conversation = await insertConversation(prisma, ids, title);
    return toConversation(conversation);
}

export async function listConversations(userId) {
    const conversations = await prisma.conversation.findMany({
        where: {
            AND: [
                { members: { some: { userId, user: { directoryHiddenAt: null } } } },
                { members: { some: { userId: { not: userId }, user: { directoryHiddenAt: null } } } },
            ],
        },
        include: conversationInclude,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return conversations.map(toConversation);
}

export async function requireMembership(userId, conversationId) {
    uuidSchema.parse(conversationId);
    const member = await prisma.conversationMember.findUnique({
        where: { userId_conversationId: { userId, conversationId } },
    });
    if (!member) throw new HttpError(403, "No perteneces a esta conversación");
}

export async function getMemberIds(conversationId) {
    const members = await prisma.conversationMember.findMany({
        where: { conversationId },
        select: { userId: true },
    });
    return members.map((member) => member.userId);
}
