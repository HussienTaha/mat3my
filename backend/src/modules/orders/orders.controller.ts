import type { Response } from "express";
import { AppError } from "../../utils/AppError.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { ordersService } from "./orders.service.js";
import { createOrderSchema, createStaffOrderSchema, updateOrderStatusSchema } from "./orders.validation.js";

function idParam(req: AuthRequest): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid id");
  return id;
}

export async function listOrders(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 9));
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const date = typeof req.query.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date) ? req.query.date : undefined;
  const types = typeof req.query.type === "string" ? req.query.type.split(",").filter(Boolean) : undefined;
  const result = await ordersService.list(status, page, limit, date, types);
  res.json({
    success: true, data: result.orders,
    pagination: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages },
  });
}

export async function createStaffOrder(req: AuthRequest, res: Response) {
  const order = await ordersService.createStaffOrder(createStaffOrderSchema.parse(req.body));
  res.status(201).json({ success: true, data: order });
}

export async function updateOrderStatus(req: AuthRequest, res: Response) {
  const dto = updateOrderStatusSchema.parse(req.body);
  res.json({ success: true, data: await ordersService.updateStatus(idParam(req), dto.status, dto.cancelReason) });
}

// Public customer endpoints, reached from the table QR.
export async function publicMenu(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await ordersService.publicMenu(req.params.token) });
}

export async function createTableOrder(req: AuthRequest, res: Response) {
  const order = await ordersService.createFromTable(req.params.token, createOrderSchema.parse(req.body));
  res.status(201).json({ success: true, data: order });
}

export async function sessionOrders(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await ordersService.sessionOrders(req.params.token) });
}
