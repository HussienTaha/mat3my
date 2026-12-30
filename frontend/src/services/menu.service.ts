import { api } from "../api/client";
import type { Category, Ingredient, MenuItem } from "../types/menu";

export interface ItemIngredientInput {
  ingredientId: number; isDefault: boolean; isRemovable: boolean; extraPriceCents: number; recipeQty?: number;
}

export const menuService = {
  async listCategories(): Promise<Category[]> {
    return (await api.get("/menu/categories")).data.data;
  },
  async createCategory(name: string): Promise<Category> {
    return (await api.post("/menu/categories", { name })).data.data;
  },
  async listItems(includeArchived = false, page = 1, limit = 9): Promise<{ items: MenuItem[]; total: number; page: number; totalPages: number }> {
    const res = await api.get("/menu/items", { params: { all: includeArchived || undefined, page, limit } });
    return { items: res.data.data, total: res.data.pagination.total, page: res.data.pagination.page, totalPages: res.data.pagination.totalPages };
  },
  async createItem(input: { categoryId: number; name: string; description?: string; priceCents: number }): Promise<MenuItem> {
    return (await api.post("/menu/items", input)).data.data;
  },
  async setAvailable(id: number, isAvailable: boolean): Promise<MenuItem> {
    return (await api.patch(`/menu/items/${id}`, { isAvailable })).data.data;
  },
  async archiveItem(id: number): Promise<MenuItem> {
    return (await api.patch(`/menu/items/${id}`, { isArchived: true })).data.data;
  },
  async updateItem(id: number, input: { categoryId?: number; name?: string; nameTranslations?: Record<string, string>; description?: string; priceCents?: number }): Promise<MenuItem> {
    return (await api.patch(`/menu/items/${id}`, input)).data.data;
  },
  async archiveCategory(id: number): Promise<Category> {
    return (await api.patch(`/menu/categories/${id}`, { isArchived: true })).data.data;
  },
  async archiveIngredient(id: number): Promise<Ingredient> {
    return (await api.patch(`/menu/ingredients/${id}`, { isArchived: true })).data.data;
  },
  async uploadItemImage(id: number, file: File): Promise<MenuItem> {
    const form = new FormData();
    form.append("image", file);
    return (await api.post(`/menu/items/${id}/image`, form)).data.data;
  },
  async deleteItem(id: number): Promise<void> {
    await api.delete(`/menu/items/${id}`);
  },
  async restoreItem(id: number): Promise<MenuItem> {
    return (await api.patch(`/menu/items/${id}`, { isArchived: false })).data.data;
  },
  async listIngredients(): Promise<Ingredient[]> {
    return (await api.get("/menu/ingredients")).data.data;
  },
  async createIngredient(name: string): Promise<Ingredient> {
    return (await api.post("/menu/ingredients", { name })).data.data;
  },
  async setItemIngredients(id: number, ingredients: ItemIngredientInput[]): Promise<MenuItem> {
    return (await api.put(`/menu/items/${id}/ingredients`, { ingredients })).data.data;
  },
};
