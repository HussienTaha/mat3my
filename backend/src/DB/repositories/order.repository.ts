import { prisma } from "../prisma.js";

const orderInclude = {
  items: { include: { modifiers: true }, orderBy: { id: "asc" as const } },
};

export const orderRepository = {
  async list(status: string | undefined, page: number, limit: number, date?: string) {
    const where: Record<string, unknown> = status ? { status: status as never } : {};
    if (date) {
      const start = new Date(`${date}T00:00:00`);
      where.createdAt = { gte: start, lt: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
    }
    const [orders, total] = await prisma.$transaction([
      prisma.order.findMany({
        where, include: orderInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.order.count({ where }),
    ]);
    return { orders, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
  },
  listBySession(sessionId: number) {
    return prisma.order.findMany({
      where: { sessionId }, include: orderInclude, orderBy: { createdAt: "desc" },
    });
  },
  findById(id: number) {
    return prisma.order.findUnique({ where: { id }, include: orderInclude });
  },
  countRecentBySession(sessionId: number, since: Date) {
    return prisma.order.count({ where: { sessionId, createdAt: { gte: since } } });
  },
  create(data: {
    type: "DINE_IN" | "TAKEAWAY";
    tableId?: number;
    sessionId?: number;
    totalCents: number;
    note?: string;
    trackingToken?: string;
    items: {
      menuItemId: number; nameSnapshot: string; priceCents: number; quantity: number; note?: string;
      modifiers: { ingredientId: number; nameSnapshot: string; kind: string; priceCents: number }[];
    }[];
  }) {
    return prisma.order.create({
      data: {
        type: data.type, tableId: data.tableId, sessionId: data.sessionId,
        totalCents: data.totalCents, note: data.note, trackingToken: data.trackingToken,
        items: {
          create: data.items.map((item) => ({
            menuItemId: item.menuItemId, nameSnapshot: item.nameSnapshot,
            priceCents: item.priceCents, quantity: item.quantity, note: item.note,
            modifiers: { create: item.modifiers },
          })),
        },
      },
      include: orderInclude,
    });
  },
  updateStatus(id: number, status: string, cancelReason?: string) {
    return prisma.order.update({
      where: { id },
      data: { status: status as never, cancelReason },
      include: orderInclude,
    });
  },
};
