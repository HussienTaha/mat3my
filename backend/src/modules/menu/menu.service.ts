import { auditLogRepository } from "../../DB/repositories/auditLog.repository.js";
import { menuRepository } from "../../DB/repositories/menu.repository.js";
import { AppError } from "../../utils/AppError.js";
import type { AuthUser } from "../../utils/request.types.js";
import type { CreateItemDto, SetItemIngredientsDto, UpdateItemDto } from "./menu.validation.js";

function conflict(err: unknown): never {
  if ((err as { code?: string }).code === "P2002") throw new AppError(409, "Name already exists");
  if ((err as { code?: string }).code === "P2003") throw new AppError(400, "Related record not found");
  throw err;
}

export const menuService = {
  listCategories: (all: boolean) => menuRepository.listCategories(all),
  async createCategory(dto: { name: string; sortOrder: number; nameTranslations?: Record<string, string> }) {
    const existing = await menuRepository.findCategoryByName(dto.name);
    if (existing) {
      if (!existing.isArchived) throw new AppError(409, "Name already exists");
      return menuRepository.updateCategory(existing.id, { isArchived: false });
    }
    try { return await menuRepository.createCategory(dto.name, dto.sortOrder, dto.nameTranslations); } catch (e) { conflict(e); }
  },
  async updateCategory(id: number, dto: Record<string, unknown>) {
    if (dto.isArchived === true) {
      const active = await menuRepository.countActiveItemsInCategory(id);
      if (active > 0) throw new AppError(409, "Archive or move the category items first");
    }
    try { return await menuRepository.updateCategory(id, dto); } catch (e) { conflict(e); }
  },

  listItems: (all: boolean, page: number, limit: number) => menuRepository.listItems(all, page, limit),
  async createItem(actor: AuthUser, dto: CreateItemDto) {
    try {
      const item = await menuRepository.createItem(dto);
      await auditLogRepository.create(actor.id, "MENU_ITEM_CREATED", "MenuItem", item.id, { priceCents: dto.priceCents });
      return item;
    } catch (e) { conflict(e); }
  },
  async updateItem(actor: AuthUser, id: number, dto: UpdateItemDto) {
    const before = await menuRepository.findItem(id);
    if (!before) throw new AppError(404, "Menu item not found");
    try {
      const item = await menuRepository.updateItem(id, dto);
      if (dto.priceCents !== undefined && dto.priceCents !== before.priceCents) {
        await auditLogRepository.create(actor.id, "MENU_PRICE_CHANGED", "MenuItem", id,
          { from: before.priceCents, to: dto.priceCents });
      }
      return item;
    } catch (e) { conflict(e); }
  },

  listIngredients: (all: boolean) => menuRepository.listIngredients(all),
  async createIngredient(name: string, nameTranslations?: Record<string, string>) {
    const existing = await menuRepository.findIngredientByName(name);
    if (existing) {
      if (!existing.isArchived) throw new AppError(409, "Name already exists");
      return menuRepository.updateIngredient(existing.id, { isArchived: false });
    }
    try { return await menuRepository.createIngredient(name, nameTranslations); } catch (e) { conflict(e); }
  },
  async updateIngredient(id: number, dto: Record<string, unknown>) {
    try { return await menuRepository.updateIngredient(id, dto); } catch (e) { conflict(e); }
  },

  async deleteArchivedItem(id: number) {
    const item = await menuRepository.findItem(id);
    if (!item) throw new AppError(404, "Item not found");
    if (!item.isArchived) throw new AppError(400, "Archive the item first");
    await menuRepository.deleteItem(id);
    return { id };
  },

  async setItemIngredients(id: number, dto: SetItemIngredientsDto) {
    const item = await menuRepository.findItem(id);
    if (!item) throw new AppError(404, "Menu item not found");
    const ids = dto.ingredients.map((i) => i.ingredientId);
    if (new Set(ids).size !== ids.length) throw new AppError(400, "Duplicate ingredient");
    try { return await menuRepository.setItemIngredients(id, dto.ingredients); } catch (e) { conflict(e); }
  },
};
