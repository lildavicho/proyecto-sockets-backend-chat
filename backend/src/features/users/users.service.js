import { prisma } from "../../config/prisma.js";
import { publicUserSelect } from "./public-user.js";

export function listUsers(userId, query) {
    const contains = { contains: query.replace(/[%_\\]/g, "\\$&"), mode: "insensitive" };
    return prisma.user.findMany({
        where: {
            id: { not: userId },
            directoryHiddenAt: null,
            ...(query && { OR: [{ name: contains }, { email: contains }] }),
        },
        select: publicUserSelect,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        take: 50,
    });
}
