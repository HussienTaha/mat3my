import type { Response } from "express";
import { AppError } from "../../utils/AppError.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { tablesService } from "./tables.service.js";
import { bulkCreateSchema, createTableSchema, updateTableSchema } from "./tables.validation.js";

function idParam(req: AuthRequest): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid id");
  return id;
}

export async function listTables(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const result = await tablesService.list(req.query.all === "true", page, limit);
  res.json({
    success: true,
    data: result.tables,
    pagination: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages },
  });
}
export async function createTable(req: AuthRequest, res: Response) {
  res.status(201).json({ success: true, data: await tablesService.create(createTableSchema.parse(req.body)) });
}
export async function bulkCreateTables(req: AuthRequest, res: Response) {
  const dto = bulkCreateSchema.parse(req.body);
  res.status(201).json({ success: true, data: await tablesService.bulkCreate(dto.count, dto.capacity) });
}
export async function updateTable(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await tablesService.update(idParam(req), updateTableSchema.parse(req.body)) });
}
export async function rotateQr(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await tablesService.rotateQr(idParam(req)) });
}
export async function openSession(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await tablesService.openSession(idParam(req), req.user!.id) });
}
export async function closeSession(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await tablesService.closeSession(idParam(req)) });
}
// Public: customer scans the table QR. No login; token is the secret.
export async function publicTable(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await tablesService.publicByToken(req.params.token) });
}
