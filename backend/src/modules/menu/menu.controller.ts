import type { Response } from "express";
import { AppError } from "../../utils/AppError.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { menuService } from "./menu.service.js";
import {
  createCategorySchema, createIngredientSchema, createItemSchema,
  setItemIngredientsSchema, updateCategorySchema, updateIngredientSchema, updateItemSchema,
} from "./menu.validation.js";

function idParam(req: AuthRequest): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid id");
  return id;
}
const all = (req: AuthRequest) => req.query.all === "true";

// Categories
export async function listCategories(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await menuService.listCategories(all(req)) });
}
export async function createCategory(req: AuthRequest, res: Response) {
  res.status(201).json({ success: true, data: await menuService.createCategory(createCategorySchema.parse(req.body)) });
}
export async function updateCategory(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await menuService.updateCategory(idParam(req), updateCategorySchema.parse(req.body)) });
}

// Items
export async function listItems(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 9));
  const result = await menuService.listItems(all(req), page, limit);
  res.json({
    success: true,
    data: result.items,
    pagination: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages },
  });
}
export async function createItem(req: AuthRequest, res: Response) {
  res.status(201).json({ success: true, data: await menuService.createItem(req.user!, createItemSchema.parse(req.body)) });
}
// Cashier may only toggle availability; everything else is manager work.
export async function updateItem(req: AuthRequest, res: Response) {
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
}
export async function deleteItem(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await menuService.deleteArchivedItem(idParam(req)) });
}
export async function setItemIngredients(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await menuService.setItemIngredients(idParam(req), setItemIngredientsSchema.parse(req.body)) });
}

// Ingredients
export async function listIngredients(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await menuService.listIngredients(all(req)) });
}
export async function createIngredient(req: AuthRequest, res: Response) {
  res.status(201).json({ success: true, data: await await (async () => { const dto = createIngredientSchema.parse(req.body); return menuService.createIngredient(dto.name, dto.nameTranslations); })() });
}
export async function updateIngredient(req: AuthRequest, res: Response) {
  res.json({ success: true, data: await menuService.updateIngredient(idParam(req), updateIngredientSchema.parse(req.body)) });
}

export async function uploadItemImage(req: AuthRequest, res: Response) {
  if (!req.file) throw new AppError(400, "Image file is required");
  const imageUrl = `/uploads/${req.file.filename}`;
  res.json({ success: true, data: await menuService.updateItem(req.user!, idParam(req), { imageUrl }) });
}
