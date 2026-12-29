import { prisma } from "../prisma.js";

const itemInclude = {
  category: { select: { id: true, name: true } },
  ingredients: {
    include: { ingredient: { select: { id: true, name: true } } },
    orderBy: { id: "asc" as const },
  },
};

export const menuRepository = {
  listCategories(includeArchived = false) {
    return prisma.category.findMany({
      where: includeArchived ? {} : { isArchived: false },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  },
  createCategory(name: string, sortOrder: number) {
    return prisma.category.create({ data: { name, sortOrder } });
  },
  findCategoryByName(name: string) {
    return prisma.category.findUnique({ where: { name } });
  },
  updateCategory(id: number, data: Record<string, unknown>) {
    return prisma.category.update({ where: { id }, data });
  },
  countActiveItemsInCategory(categoryId: number) {
    return prisma.menuItem.count({ where: { categoryId, isArchived: false } });
  },

  listItems(includeArchived = false) {
    return prisma.menuItem.findMany({
      where: includeArchived ? {} : { isArchived: false },
      include: itemInclude,
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    });
  },
  findItem(id: number) {
    return prisma.menuItem.findUnique({ where: { id }, include: itemInclude });
  },
  createItem(data: { categoryId: number; name: string; description?: string; priceCents: number; imageUrl?: string; sortOrder: number }) {
    return prisma.menuItem.create({ data, include: itemInclude });
  },
  deleteItem(id: number) {
    return prisma.menuItem.delete({ where: { id } });
  },
  updateItem(id: number, data: Record<string, unknown>) {
    return prisma.menuItem.update({ where: { id }, data, include: itemInclude });
  },

  listIngredients(includeArchived = false) {
    return prisma.ingredient.findMany({
      where: includeArchived ? {} : { isArchived: false },
      orderBy: { name: "asc" },
    });
  },
  createIngredient(name: string) {
    return prisma.ingredient.create({ data: { name } });
  },
  findIngredientByName(name: string) {
    return prisma.ingredient.findUnique({ where: { name } });
  },
  updateIngredient(id: number, data: Record<string, unknown>) {
    return prisma.ingredient.update({ where: { id }, data });
  },

  async setItemIngredients(
    menuItemId: number,
    links: { ingredientId: number; isDefault: boolean; isRemovable: boolean; extraPriceCents: number }[],
  ) {
    await prisma.$transaction([
      prisma.menuItemIngredient.deleteMany({ where: { menuItemId } }),
      prisma.menuItemIngredient.createMany({
        data: links.map((l) => ({ menuItemId, ...l })),
      }),
    ]);
    return this.findItem(menuItemId);
  },
};
