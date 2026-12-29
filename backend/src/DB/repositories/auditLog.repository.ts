import { prisma } from "../prisma.js";

export const auditLogRepository = {
  create(actorId: number | null, action: string, entity: string, entityId?: number, details?: Record<string, unknown>) {
    return prisma.auditLog.create({
      data: { actorId, action, entity, entityId, details: details as never },
    });
  },
  list(limit = 100) {
    return prisma.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { id: true, username: true, name: true, role: true } } },
    });
  },
};
