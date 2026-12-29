import { prisma } from "../prisma.js";

const sessionInclude = {
  sessions: { where: { closedAt: null }, orderBy: { id: "desc" as const }, take: 1 },
};

export const tableRepository = {
  list(includeArchived = false) {
    return prisma.restaurantTable.findMany({
      where: includeArchived ? {} : { isArchived: false },
      include: sessionInclude,
      orderBy: { number: "asc" },
    });
  },
  findById(id: number) {
    return prisma.restaurantTable.findUnique({ where: { id }, include: sessionInclude });
  },
  findByToken(qrToken: string) {
    return prisma.restaurantTable.findUnique({ where: { qrToken }, include: sessionInclude });
  },
  maxNumber() {
    return prisma.restaurantTable.aggregate({ _max: { number: true } });
  },
  create(data: { number: number; name?: string; capacity: number; qrToken: string }) {
    return prisma.restaurantTable.create({ data, include: sessionInclude });
  },
  createMany(rows: { number: number; capacity: number; qrToken: string }[]) {
    return prisma.restaurantTable.createMany({ data: rows });
  },
  update(id: number, data: Record<string, unknown>) {
    return prisma.restaurantTable.update({ where: { id }, data, include: sessionInclude });
  },
  openSession(tableId: number, openedById: number) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.tableSession.create({ data: { tableId, openedById } });
      await tx.restaurantTable.update({ where: { id: tableId }, data: { status: "OCCUPIED" } });
      return session;
    });
  },
  closeSession(sessionId: number, tableId: number) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.tableSession.update({ where: { id: sessionId }, data: { closedAt: new Date() } });
      await tx.restaurantTable.update({ where: { id: tableId }, data: { status: "AVAILABLE" } });
      return session;
    });
  },
};
