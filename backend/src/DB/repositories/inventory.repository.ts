import { prisma } from "../prisma.js";

export const inventoryRepository = {
  async list(page: number, limit: number, search?: string, lowOnly = false) {
    const where: Record<string, unknown> = { isArchived: false };
    if (search) where.name = { contains: search, mode: "insensitive" };
    if (lowOnly) where.stockQty = { lte: 0 };
    const [ingredients, total] = await prisma.$transaction([
      prisma.ingredient.findMany({
        where, orderBy: { name: "asc" },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.ingredient.count({ where }),
    ]);
    return { ingredients, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
  },
  update(id: number, data: { unit?: string; minQty?: number; costCents?: number }) {
    return prisma.ingredient.update({ where: { id }, data });
  },
  adjust(id: number, deltaQty: number, reason: string, note?: string) {
    return prisma.$transaction(async (tx) => {
      if (deltaQty < 0) {
        const guarded = await tx.ingredient.updateMany({
          where: { id, stockQty: { gte: -deltaQty } },
          data: { stockQty: { increment: deltaQty } },
        });
        if (guarded.count === 0) throw new Error("NEGATIVE_STOCK");
      }
      const ingredient = deltaQty < 0
        ? await tx.ingredient.findUniqueOrThrow({ where: { id } })
        : await tx.ingredient.update({
            where: { id }, data: { stockQty: { increment: deltaQty } },
          });
      await tx.stockMovement.create({ data: { ingredientId: id, deltaQty, reason, note } });
      return ingredient;
    });
  },
  movements(page: number, limit: number) {
    return prisma.$transaction([
      prisma.stockMovement.findMany({
        orderBy: { id: "desc" }, skip: (page - 1) * limit, take: limit,
      }),
      prisma.stockMovement.count(),
    ]).then(([movements, total]) => ({
      movements, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)),
    }));
  },
};
