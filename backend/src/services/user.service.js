import { prisma } from "../config/prisma.js";
import { publicUserSelect } from "../utils/public-user.js";

export function listUsers(userId, limit = 50) {
    return prisma.user.findMany({
        where: { id: { not: userId } },
        select: publicUserSelect,
        orderBy: { name: "asc" },
        take: limit,
    });
}
