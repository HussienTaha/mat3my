import { Router, type Response } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { AppError } from "../../utils/AppError.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { usersService } from "./users.service.js";
import { createUserSchema, resetPasswordSchema, resetPinSchema, updateUserSchema } from "./users.validation.js";

export const usersRouter = Router();
usersRouter.use(authenticate, authorize("ADMIN", "MANAGER"));

function idParam(req: AuthRequest): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid user id");
  return id;
}

usersRouter.get("/", async (_req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await usersService.list() }); } catch (err) { next(err); }
});

usersRouter.post("/", async (req: AuthRequest, res: Response, next) => {
  try {
    const user = await usersService.create(req.user!, createUserSchema.parse(req.body));
    res.status(201).json({ success: true, data: user });
  } catch (err) { next(err); }
});

usersRouter.patch("/:id", async (req: AuthRequest, res: Response, next) => {
  try {
    const user = await usersService.update(req.user!, idParam(req), updateUserSchema.parse(req.body));
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

usersRouter.post("/:id/reset-password", async (req: AuthRequest, res: Response, next) => {
  try {
    await usersService.resetPassword(req.user!, idParam(req), resetPasswordSchema.parse(req.body).password);
    res.json({ success: true, message: "Password reset" });
  } catch (err) { next(err); }
});

usersRouter.post("/:id/reset-pin", async (req: AuthRequest, res: Response, next) => {
  try {
    await usersService.resetPin(req.user!, idParam(req), resetPinSchema.parse(req.body).pin);
    res.json({ success: true, message: "PIN reset" });
  } catch (err) { next(err); }
});

usersRouter.get("/audit-logs", authorize("ADMIN"), async (_req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await usersService.auditLogs() }); } catch (err) { next(err); }
});
