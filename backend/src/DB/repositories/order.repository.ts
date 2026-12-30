import { prisma } from "../prisma.js";

const orderInclude = {
  invoice: { select: { id: true, status: true } },
  items: { include: { modifiers: true }, orderBy: { id: "asc" as const } },
};

export const orderRepository = {
  async itemCountsSince(start: Date) {
    const rows = await prisma.orderItem.groupBy({
      by: ["menuItemId"],
      where: { order: { status: { not: "CANCELLED" }, createdAt: { gte: start } } },
      _sum: { quantity: true },
    });
    return new Map(rows.map((r) => [r.menuItemId, r._sum.quantity ?? 0]));
  },
  async popularityCounts() {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(dayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const [day, week, month] = await Promise.all([
      this.itemCountsSince(dayStart),
      this.itemCountsSince(weekStart),
      this.itemCountsSince(monthStart),
    ]);
    return { day, week, month };
  },
  async list(status: string | undefined, page: number, limit: number, date?: string, types?: string[]) {
    const where: Record<string, unknown> = status ? { status: status as never } : {};
    if (types && types.length > 0) where.type = { in: types as never[] };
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
    type: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
    customerName?: string;
    customerPhone?: string;
    customerAddress?: string;
    deliveryFeeCents?: number;
    tableId?: number;
    sessionId?: number;
    totalCents: number;
    note?: string;
    trackingToken?: string;
    deductions?: { ingredientId: number; qty: number }[];
    items: {
      menuItemId: number; nameSnapshot: string; priceCents: number; quantity: number; note?: string;
      modifiers: { ingredientId: number | null; nameSnapshot: string; kind: string; priceCents: number }[];
    }[];
  }) {
    return prisma.$transaction(async (tx) => {
      // Stock is tracking-only: deduct even if it goes negative, never block an order.
      for (const d of data.deductions ?? []) {
        await tx.ingredient.update({
          where: { id: d.ingredientId },
          data: { stockQty: { decrement: d.qty } },
        });
      }
      const order = await tx.order.create({
        data: {
          type: data.type, tableId: data.tableId, sessionId: data.sessionId,
          totalCents: data.totalCents, note: data.note, trackingToken: data.trackingToken,
          customerName: data.customerName, customerPhone: data.customerPhone,
          customerAddress: data.customerAddress, deliveryFeeCents: data.deliveryFeeCents ?? 0,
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
      for (const d of data.deductions ?? []) {
        await tx.stockMovement.create({
          data: { ingredientId: d.ingredientId, deltaQty: -d.qty, reason: "ORDER", orderId: order.id },
        });
      }
      return order;
    });
  },
  async cancelWithRestore(id: number, cancelReason?: string) {
    return prisma.$transaction(async (tx) => {
      const movements = await tx.stockMovement.findMany({ where: { orderId: id, reason: "ORDER" } });
      for (const m of movements) {
        await tx.ingredient.update({
          where: { id: m.ingredientId }, data: { stockQty: { increment: -m.deltaQty } },
        });
        await tx.stockMovement.create({
          data: { ingredientId: m.ingredientId, deltaQty: -m.deltaQty, reason: "CANCEL_RESTORE", orderId: id },
        });
      }
      return tx.order.update({
        where: { id }, data: { status: "CANCELLED", cancelReason }, include: orderInclude,
      });
    });
  },
  async updateStatus(id: number, status: string, cancelReason?: string, fromStatus?: string) {
    const claimed = await prisma.order.updateMany({
      where: { id, ...(fromStatus ? { status: fromStatus as never } : {}) },
      data: { status: status as never, cancelReason },
    });
    if (claimed.count === 0) throw new Error("ORDER_ALREADY_MOVED");
    return prisma.order.findUniqueOrThrow({ where: { id }, include: orderInclude });
  },
};
