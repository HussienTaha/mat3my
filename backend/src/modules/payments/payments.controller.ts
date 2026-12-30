import type { Response } from "express";
import { AppError } from "../../utils/AppError.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { paymentsService } from "./payments.service.js";
import {
  cancelInvoiceSchema, closeShiftSchema, openShiftSchema, payOrderSchema, paySessionSchema, settingsSchema,
} from "./payments.validation.js";

function idParam(req: AuthRequest): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid id");
  return id;
}

export async function getSettings(_req: AuthRequest, res: Response) {
  res.json({ success: true, data: await paymentsService.settings() });
}
export async function updateSettings(req: AuthRequest, res: Response) {
  const dto = settingsSchema.parse(req.body);
  res.json({ success: true, data: await paymentsService.updateSettings(dto) });
}
export async function tableBill(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await paymentsService.bill(idParam(req)) });
}
export async function payTable(req: AuthRequest, res: Response) {
  const invoice = await paymentsService.pay(req.user!, idParam(req), paySessionSchema.parse(req.body));
  res.status(201).json({ success: true, data: invoice });
}
export async function payOrder(req: AuthRequest, res: Response) {
  const dto = payOrderSchema.parse(req.body);
  const invoice = await paymentsService.payOrder(req.user!, idParam(req), dto.method);
  res.status(201).json({ success: true, data: invoice });
}
export async function listInvoices(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const result = await paymentsService.listInvoices(page, limit);
  res.json({
    success: true, data: result.invoices,
    pagination: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages },
  });
}
export async function cancelInvoice(req: AuthRequest, res: Response) {
  const dto = cancelInvoiceSchema.parse(req.body);
  res.json({ success: true, data: await paymentsService.cancelInvoice(req.user!, idParam(req), dto.reason) });
}
export async function openShift(req: AuthRequest, res: Response) {
  const dto = openShiftSchema.parse(req.body);
  res.status(201).json({ success: true, data: await paymentsService.openShift(req.user!, dto.openingCashCents) });
}
export async function currentShift(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await paymentsService.currentShift(req.user!) });
}
export async function closeShift(req: AuthRequest, res: Response) {
  const dto = closeShiftSchema.parse(req.body);
  res.json({ success: true, data: await paymentsService.closeShift(req.user!, dto.countedCashCents) });
}

export async function dailyAccounts(req: AuthRequest, res: Response) {
  const date = typeof req.query.date === "string" ? req.query.date : new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new AppError(400, "Invalid date");
  res.json({ success: true, data: await paymentsService.dailyAccounts(date) });
}

export async function uploadLogo(req: AuthRequest, res: Response) {
  if (!req.file) throw new AppError(400, "No image uploaded");
  const settings = await paymentsService.settings();
  const updated = await paymentsService.updateSettings({
    taxPercent: settings.taxPercent, servicePercent: settings.servicePercent,
    logoUrl: `/uploads/${req.file.filename}`,
  });
  res.json({ success: true, data: updated });
}
