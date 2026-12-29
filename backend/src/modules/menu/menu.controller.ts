import { Router, type Response } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { AppError } from "../../utils/AppError.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { menuService } from "./menu.service.js";
import {
  createCategorySchema, createIngredientSchema, createItemSchema,
  setItemIngredientsSchema, updateCategorySchema, updateIngredientSchema, updateItemSchema,
} from "./menu.validation.js";

export const menuRouter = Router();
menuRouter.use(authenticate);

const managers = authorize("ADMIN", "MANAGER");

function idParam(req: AuthRequest): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid id");
  return id;
}
const all = (req: AuthRequest) => req.query.all === "true";

// Categories
menuRouter.get("/categories", async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await menuService.listCategories(all(req)) }); } catch (e) { next(e); }
});
menuRouter.post("/categories", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.status(201).json({ success: true, data: await menuService.createCategory(createCategorySchema.parse(req.body)) }); } catch (e) { next(e); }
});
menuRouter.patch("/categories/:id", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await menuService.updateCategory(idParam(req), updateCategorySchema.parse(req.body)) }); } catch (e) { next(e); }
});

// Items — cashier may only toggle availability; everything else is manager work.
menuRouter.get("/items", async (req: AuthRequest, res: Response, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 9));
    const result = await menuService.listItems(all(req), page, limit);
    res.json({ success: true, data: result.items, pagination: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages } });
  } catch (e) { next(e); }
});
menuRouter.post("/items", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.status(201).json({ success: true, data: await menuService.createItem(req.user!, createItemSchema.parse(req.body)) }); } catch (e) { next(e); }
});
menuRouter.patch("/items/:id", async (req: AuthRequest, res: Response, next) => {
  try {
    const dto = updateItemSchema.parse(req.body);
    const keys = Object.keys(dto);
    const cashierToggleOnly = keys.length === 1 && keys[0] === "isAvailable";
    if (!cashierToggleOnly && !["ADMIN", "MANAGER"].includes(req.user!.role)) {
      throw new AppError(403, "Insufficient permissions");
    }
    if (cashierToggleOnly && !["ADMIN", "MANAGER", "CASHIER"].includes(req.user!.role)) {
      throw new AppError(403, "Insufficient permissions");
    }
    res.json({ success: true, data: await menuService.updateItem(req.user!, idParam(req), dto) });
  } catch (e) { next(e); }
});
menuRouter.delete("/items/:id", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await menuService.deleteArchivedItem(idParam(req)) }); } catch (e) { next(e); }
});

menuRouter.put("/items/:id/ingredients", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await menuService.setItemIngredients(idParam(req), setItemIngredientsSchema.parse(req.body)) }); } catch (e) { next(e); }
});

// Ingredients
menuRouter.get("/ingredients", async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await menuService.listIngredients(all(req)) }); } catch (e) { next(e); }
});
menuRouter.post("/ingredients", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.status(201).json({ success: true, data: await menuService.createIngredient(createIngredientSchema.parse(req.body).name) }); } catch (e) { next(e); }
});
menuRouter.patch("/ingredients/:id", managers, async (req: AuthRequest, res: Response, next) => {
  try { res.json({ success: true, data: await menuService.updateIngredient(idParam(req), updateIngredientSchema.parse(req.body)) }); } catch (e) { next(e); }
});
