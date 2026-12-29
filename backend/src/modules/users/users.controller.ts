import type { Response } from "express";
import { AppError } from "../../utils/AppError.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { usersService } from "./users.service.js";
import { createUserSchema, resetPasswordSchema, resetPinSchema, updateUserSchema } from "./users.validation.js";

function idParam(req: AuthRequest): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid user id");
  return id;
}

export async function listUsers(_req: AuthRequest, res: Response) {
  res.json({ success: true, data: await usersService.list() });
}

export async function createUser(req: AuthRequest, res: Response) {
  const user = await usersService.create(req.user!, createUserSchema.parse(req.body));
  res.status(201).json({ success: true, data: user });
}

export async function updateUser(req: AuthRequest, res: Response) {
  const user = await usersService.update(req.user!, idParam(req), updateUserSchema.parse(req.body));
  res.json({ success: true, data: user });
}

export async function resetPassword(req: AuthRequest, res: Response) {
  await usersService.resetPassword(req.user!, idParam(req), resetPasswordSchema.parse(req.body).password);
  res.json({ success: true, message: "Password reset" });
}

export async function resetPin(req: AuthRequest, res: Response) {
  await usersService.resetPin(req.user!, idParam(req), resetPinSchema.parse(req.body).pin);
  res.json({ success: true, message: "PIN reset" });
}

export async function listAuditLogs(_req: AuthRequest, res: Response) {
  res.json({ success: true, data: await usersService.auditLogs() });
}
