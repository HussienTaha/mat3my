import { randomBytes } from "node:crypto";
import { prisma } from "../../DB/prisma.js";
import { tableRepository } from "../../DB/repositories/table.repository.js";
import { AppError } from "../../utils/AppError.js";

const newToken = () => randomBytes(24).toString("hex");

function present<T extends { sessions: unknown[] }>(table: T) {
  const { sessions, ...rest } = table;
  return { ...rest, openSession: sessions[0] ?? null };
}

export const tablesService = {
  async list(all: boolean, page = 1, limit = 12) {
    const result = await tableRepository.list(all, page, limit);
    return { ...result, tables: result.tables.map(present) };
  },
  async create(dto: { number: number; name?: string; capacity: number }) {
    try {
      return present(await tableRepository.create({ ...dto, qrToken: newToken() }));
    } catch (e) {
      if ((e as { code?: string }).code === "P2002") throw new AppError(409, "Table number already exists");
      throw e;
    }
  },
  async bulkCreate(count: number, capacity: number) {
    const max = await tableRepository.maxNumber();
    const start = (max._max.number ?? 0) + 1;
    const rows = Array.from({ length: count }, (_, i) => ({ number: start + i, capacity, qrToken: newToken() }));
    await tableRepository.createMany(rows);
    return (await this.list(false, 1, 100)).tables;
  },
  async update(id: number, dto: Record<string, unknown>) {
    const table = await tableRepository.findById(id);
    if (!table) throw new AppError(404, "Table not found");
    return present(await tableRepository.update(id, dto));
  },
  async rotateQr(id: number) {
    const table = await tableRepository.findById(id);
    if (!table) throw new AppError(404, "Table not found");
    return present(await tableRepository.update(id, { qrToken: newToken() }));
  },
  async openSession(id: number, userId: number) {
    const table = await tableRepository.findById(id);
    if (!table || table.isArchived) throw new AppError(404, "Table not found");
    if (table.status === "OUT_OF_SERVICE") throw new AppError(400, "Table is out of service");
    if (table.sessions.length > 0) throw new AppError(409, "Table already has an open session");
    await tableRepository.openSession(id, userId);
    return present((await tableRepository.findById(id))!);
  },
  async closeSession(id: number) {
    const table = await tableRepository.findById(id);
    if (!table) throw new AppError(404, "Table not found");
    const session = table.sessions[0];
    if (!session) throw new AppError(409, "Table has no open session");
    const unpaid = await prisma.order.count({
      where: { sessionId: session.id, status: { notIn: ["CANCELLED", "COMPLETED"] } },
    });
    if (unpaid > 0) throw new AppError(409, "Table has unpaid orders, pay from cashier first");
    await tableRepository.closeSession(session.id, id);
    return present((await tableRepository.findById(id))!);
  },
  async publicByToken(token: string) {
    const table = await tableRepository.findByToken(token);
    if (!table || table.isArchived) throw new AppError(404, "Table not found");
    return {
      number: table.number,
      name: table.name,
      status: table.status,
      sessionOpen: table.sessions.length > 0,
    };
  },
};
