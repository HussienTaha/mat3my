import { Router, type Response } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { AppError } from "../../utils/AppError.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { tablesService } from "./tables.service.js";
import { bulkCreateSchema, createTableSchema, updateTableSchema } from "./tables.validation.js";

export const tablesRouter = Router();
tablesRouter.use(authenticate);
const managers = authorize("ADMIN", "MANAGER");
const floorStaff = authorize("ADMIN", "MANAGER", "CASHIER", "WAITER");

function idParam(req: AuthRequest): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid id");
  return id;
}

tablesRouter.get("/", async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await tablesService.list(req.query.all === "true") }); } catch (e) { next(e); }
});
tablesRouter.post("/", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.status(201).json({ success: true, data: await tablesService.create(createTableSchema.parse(req.body)) }); } catch (e) { next(e); }
});
tablesRouter.post("/bulk", managers, async (req: AuthRequest, res: Response, next) => {
  try {
    const dto = bulkCreateSchema.parse(req.body);
    res.status(201).json({ success: true, data: await tablesService.bulkCreate(dto.count, dto.capacity) });
  } catch (e) { next(e); }
});
tablesRouter.patch("/:id", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await tablesService.update(idParam(req), updateTableSchema.parse(req.body)) }); } catch (e) { next(e); }
});
tablesRouter.post("/:id/rotate-qr", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await tablesService.rotateQr(idParam(req)) }); } catch (e) { next(e); }
});
tablesRouter.post("/:id/open-session", floorStaff, async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await tablesService.openSession(idParam(req), req.user!.id) }); } catch (e) { next(e); }
});
tablesRouter.post("/:id/close-session", floorStaff, async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await tablesService.closeSession(idParam(req)) }); } catch (e) { next(e); }
});

// Public: customer scans the table QR. No login; token is the secret.
export const publicTablesRouter = Router();
publicTablesRouter.get("/:token", async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await tablesService.publicByToken(req.params.token) }); } catch (e) { next(e); }
});
