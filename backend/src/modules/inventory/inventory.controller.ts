import type { Response } from "express";
import { inventoryRepository } from "../../DB/repositories/inventory.repository.js";
import { AppError } from "../../utils/AppError.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { adjustStockSchema, updateIngredientStockSchema } from "./inventory.validation.js";

function idParam(req: AuthRequest): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid id");
  return id;
}
function paging(req: AuthRequest) {
  return {
    page: Math.max(1, Number(req.query.page) || 1),
    limit: Math.min(50, Math.max(1, Number(req.query.limit) || 12)),
  };
}

export async function listInventory(req: AuthRequest, res: Response) {
  const { page, limit } = paging(req);
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  const result = await inventoryRepository.list(page, limit, search, req.query.low === "true");
  res.json({
    success: true, data: result.ingredients,
    pagination: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages },
  });
}
export async function updateIngredientStock(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await inventoryRepository.update(idParam(req), updateIngredientStockSchema.parse(req.body)) });
}
export async function adjustStock(req: AuthRequest, res: Response) {
  const dto = adjustStockSchema.parse(req.body);
  try {
    res.json({ success: true, data: await inventoryRepository.adjust(idParam(req), dto.deltaQty, dto.reason, dto.note) });
  } catch (err) {
    if (err instanceof Error && err.message === "NEGATIVE_STOCK") {
      throw new AppError(409, "Stock cannot go below zero");
    }
    throw err;
  }
}
export async function listMovements(req: AuthRequest, res: Response) {
  const { page, limit } = paging(req);
  const result = await inventoryRepository.movements(page, limit);
  res.json({
    success: true, data: result.movements,
    pagination: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages },
  });
}
