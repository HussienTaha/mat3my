import { prisma } from "../prisma.js";

export const paymentRepository = {
  settings() {
    return prisma.setting.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  },
  updateSettings(data: { taxPercent: number; servicePercent: number; restaurantName?: string; logoUrl?: string }) {
    return prisma.setting.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    });
  },
  openShiftFor(cashierId: number) {
    return prisma.shift.findFirst({ where: { cashierId, closedAt: null }, orderBy: { id: "desc" } });
  },
  createShift(cashierId: number, openingCashCents: number) {
    return prisma.shift.create({ data: { cashierId, openingCashCents } });
  },
  async closeShift(id: number, countedCashCents: number) {
    const cash = await prisma.payment.aggregate({
      where: { shiftId: id, method: "CASH", status: "COMPLETED" },
      _sum: { amountCents: true },
    });
    const shift = await prisma.shift.update({
      where: { id },
      data: { countedCashCents, closedAt: new Date() },
    });
    const expectedCashCents = shift.openingCashCents + (cash._sum.amountCents ?? 0);
    return { ...shift, expectedCashCents, differenceCents: countedCashCents - expectedCashCents };
  },
  sessionBill(sessionId: number) {
    return prisma.order.findMany({
      where: { sessionId, status: { not: "CANCELLED" } },
      include: { items: { include: { modifiers: true } } },
      orderBy: { id: "asc" },
    });
  },
  async paySession(data: {
    sessionId: number; tableId: number; subtotalCents: number; discountCents: number;
    taxCents: number; serviceCents: number; totalCents: number; shiftId?: number;
    payments: { method: string; amountCents: number }[];
  }) {
    return prisma.$transaction(async (tx) => {
      const claimed = await tx.tableSession.updateMany({
        where: { id: data.sessionId, closedAt: null },
        data: { closedAt: new Date() },
      });
      if (claimed.count === 0) throw new Error("SESSION_ALREADY_CLOSED");
      const invoice = await tx.invoice.create({
        data: {
          sessionId: data.sessionId, tableId: data.tableId,
          subtotalCents: data.subtotalCents, discountCents: data.discountCents,
          taxCents: data.taxCents, serviceCents: data.serviceCents, totalCents: data.totalCents,
          payments: { create: data.payments.map((p) => ({ ...p, shiftId: data.shiftId })) },
        },
        include: { payments: true },
      });
      await tx.order.updateMany({
        where: { sessionId: data.sessionId, status: { not: "CANCELLED" } },
        data: { status: "COMPLETED" },
      });
      await tx.restaurantTable.update({ where: { id: data.tableId }, data: { status: "AVAILABLE" } });
      return invoice;
    });
  },
  orderById(id: number) {
    return prisma.order.findUnique({ where: { id }, include: { items: true } });
  },
  invoiceForOrder(orderId: number) {
    return prisma.invoice.findUnique({ where: { orderId } });
  },
  async payOrder(data: { orderId: number; subtotalCents: number; deliveryFeeCents: number; totalCents: number; shiftId?: number; method: string }) {
    return prisma.invoice.create({
      data: {
        orderId: data.orderId, channel: "DELIVERY_TAKEAWAY",
        subtotalCents: data.subtotalCents, discountCents: 0, taxCents: 0, serviceCents: 0,
        deliveryFeeCents: data.deliveryFeeCents, totalCents: data.totalCents,
        payments: { create: [{ method: data.method, amountCents: data.totalCents, shiftId: data.shiftId }] },
      },
      include: { payments: true },
    });
  },
  listInvoices(page: number, limit: number) {
    return prisma.$transaction([
      prisma.invoice.findMany({
        include: { payments: true }, orderBy: { id: "desc" },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.invoice.count(),
    ]).then(([invoices, total]) => ({
      invoices, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)),
    }));
  },
  invoicesBetween(start: Date, end: Date) {
    return prisma.invoice.findMany({
      where: { createdAt: { gte: start, lt: end } },
      include: { payments: true },
      orderBy: { id: "asc" },
    });
  },
  async cancelInvoice(id: number, reason: string) {
    return prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.update({
        where: { id }, data: { status: "CANCELLED", cancelReason: reason },
        include: { payments: true },
      });
      await tx.payment.updateMany({ where: { invoiceId: id }, data: { status: "REFUNDED" } });
      return invoice;
    });
  },
};
