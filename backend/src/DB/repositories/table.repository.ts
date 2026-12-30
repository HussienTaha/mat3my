import { prisma } from "../prisma.js";

const sessionInclude = {
  sessions: { where: { closedAt: null }, orderBy: { id: "desc" as const }, take: 1 },
};

export const tableRepository = {
  async list(includeArchived = false, page = 1, limit = 12) {
    const where = includeArchived ? {} : { isArchived: false };
    const [tables, total] = await prisma.$transaction([
      prisma.restaurantTable.findMany({
        where,
        include: sessionInclude,
        orderBy: { number: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.restaurantTable.count({ where }),
    ]);
    return { tables, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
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
      const code = String(Math.floor(1000 + Math.random() * 9000));
      const session = await tx.tableSession.create({ data: { tableId, openedById, code } });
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
