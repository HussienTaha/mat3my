import { menuRepository } from "../../DB/repositories/menu.repository.js";
import { orderRepository } from "../../DB/repositories/order.repository.js";
import { tableRepository } from "../../DB/repositories/table.repository.js";
import { AppError } from "../../utils/AppError.js";
import { randomBytes } from "node:crypto";
import { emitOrderCreated, emitOrderUpdated } from "../../socket.js";
import type { createOrderSchema, createStaffOrderSchema } from "./orders.validation.js";
import type { z } from "zod";

type CreateOrderDto = z.infer<typeof createOrderSchema>;
type CreateStaffOrderDto = z.infer<typeof createStaffOrderSchema>;

const transitions: Record<string, string[]> = {
  NEW: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["SERVED", "OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["COMPLETED"],
  SERVED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};


type OrderLineInput = CreateOrderDto["items"][number] & {
  extraPriceOverrides?: { ingredientId: number; priceCents: number }[];
  customExtras?: { name: string; priceCents: number }[];
};

async function buildOrderLines(items: OrderLineInput[]) {
  const built = [];
  const deductions = new Map<number, number>();
  let totalCents = 0;
  for (const line of items) {
    const item = await menuRepository.findItem(line.menuItemId);
    if (!item || item.isArchived || !item.isAvailable) throw new AppError(400, "Item is not available");
    const links = new Map(item.ingredients.map((l) => [l.ingredientId, l]));
    const modifiers = [];
    let linePrice = item.priceCents;
    for (const ingredientId of line.removedIngredientIds) {
      const link = links.get(ingredientId);
      if (!link || !link.isDefault || !link.isRemovable) throw new AppError(400, "Ingredient cannot be removed");
      modifiers.push({ ingredientId, nameSnapshot: link.ingredient.name, kind: "REMOVED", priceCents: 0 });
    }
    const overrides = new Map((line.extraPriceOverrides ?? []).map((o) => [o.ingredientId, o.priceCents]));
    for (const ingredientId of line.extraIngredientIds) {
      const link = links.get(ingredientId);
      if (!link) throw new AppError(400, "Extra is not available for this item");
      const priceCents = overrides.get(ingredientId) ?? link.extraPriceCents;
      modifiers.push({ ingredientId, nameSnapshot: link.ingredient.name, kind: "EXTRA", priceCents });
      linePrice += priceCents;
    }
    for (const custom of line.customExtras ?? []) {
      modifiers.push({ ingredientId: null, nameSnapshot: custom.name, kind: "EXTRA", priceCents: custom.priceCents });
      linePrice += custom.priceCents;
    }
    for (const link of item.ingredients) {
      const removed = line.removedIngredientIds.includes(link.ingredientId);
      const extra = line.extraIngredientIds.includes(link.ingredientId);
      const portions = (link.isDefault && !removed ? 1 : 0) + (extra ? 1 : 0);
      if (portions > 0) {
        deductions.set(link.ingredientId, (deductions.get(link.ingredientId) ?? 0) + link.recipeQty * portions * line.quantity);
      }
    }
    totalCents += linePrice * line.quantity;
    built.push({
      menuItemId: item.id, nameSnapshot: item.name, priceCents: linePrice,
      quantity: line.quantity, note: line.note, modifiers,
    });
  }
  return { built, deductions, totalCents };
}

async function createBuiltOrder(data: Parameters<typeof orderRepository.create>[0]) {
  try {
    const order = await orderRepository.create(data);
    emitOrderCreated(order);
    return order;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("OUT_OF_STOCK:")) {
      throw new AppError(409, `Out of stock: ${err.message.slice("OUT_OF_STOCK:".length)}`);
    }
    throw err;
  }
}

export const ordersService = {
  list: (status: string | undefined, page: number, limit: number, date?: string, types?: string[]) => orderRepository.list(status, page, limit, date, types),

  async publicMenu(token: string) {
    const table = await tableRepository.findByToken(token);
    if (!table || table.isArchived) throw new AppError(404, "Table not found");
    const [categories, paged, counts] = await Promise.all([
      menuRepository.listCategories(false),
      menuRepository.listItems(false, 1, 50),
      orderRepository.popularityCounts(),
    ]);
    const available = paged.items.filter((i) => i.isAvailable);
    const ranked = [...available]
      .sort((a, b) => (counts.month.get(b.id) ?? 0) - (counts.month.get(a.id) ?? 0))
      .filter((i) => (counts.month.get(i.id) ?? 0) > 0)
      .slice(0, 3)
      .map((i) => i.id);
    return {
      table: { number: table.number, name: table.name, sessionOpen: table.sessions.length > 0 },
      categories,
      items: available.map((i) => ({
        ...i,
        orderedToday: counts.day.get(i.id) ?? 0,
        orderedThisWeek: counts.week.get(i.id) ?? 0,
        orderedThisMonth: counts.month.get(i.id) ?? 0,
        isBestSeller: ranked.includes(i.id),
      })),
    };
  },

  async sessionOrders(token: string) {
    const table = await tableRepository.findByToken(token);
    if (!table || table.isArchived) throw new AppError(404, "Table not found");
    const session = table.sessions[0];
    if (!session) return [];
    return orderRepository.listBySession(session.id);
  },

  async createFromTable(token: string, dto: CreateOrderDto) {
    const table = await tableRepository.findByToken(token);
    if (!table || table.isArchived) throw new AppError(404, "Table not found");
    const session = table.sessions[0];
    if (!session) throw new AppError(409, "Table session is not open");
    if (session.code && dto.sessionCode !== session.code) {
      throw new AppError(403, "Session code is required or wrong");
    }
    const recent = await orderRepository.countRecentBySession(session.id, new Date(Date.now() - 60_000));
    if (recent >= 5) throw new AppError(429, "Too many orders, wait a minute");

    const { built, deductions, totalCents } = await buildOrderLines(dto.items);
    return createBuiltOrder({
      type: "DINE_IN", tableId: table.id, sessionId: session.id,
      totalCents, note: dto.note, items: built,
      trackingToken: randomBytes(24).toString("hex"),
      deductions: [...deductions].map(([ingredientId, qty]) => ({ ingredientId, qty })),
    });
  },

  async createStaffOrder(dto: CreateStaffOrderDto) {
    const { built, deductions, totalCents } = await buildOrderLines(dto.items);
    const deliveryFeeCents = dto.type === "DELIVERY" ? dto.deliveryFeeCents : 0;
    return createBuiltOrder({
      type: dto.type,
      totalCents: totalCents + deliveryFeeCents,
      note: dto.note, items: built,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      customerAddress: dto.type === "DELIVERY" ? dto.customerAddress : undefined,
      deliveryFeeCents,
      deductions: [...deductions].map(([ingredientId, qty]) => ({ ingredientId, qty })),
    });
  },

  async updateStatus(id: number, status: string, cancelReason?: string) {
    const order = await orderRepository.findById(id);
    if (!order) throw new AppError(404, "Order not found");
    if (!transitions[order.status]?.includes(status)) {
      throw new AppError(400, `Cannot move order from ${order.status} to ${status}`);
    }
    if (status === "CANCELLED" && !cancelReason) throw new AppError(400, "Cancel reason is required");
    let updated;
    try {
      updated = status === "CANCELLED" && order.status === "NEW"
        ? await orderRepository.cancelWithRestore(id, cancelReason)
        : await orderRepository.updateStatus(id, status, cancelReason, order.status);
    } catch (err) {
      if (err instanceof Error && err.message === "ORDER_ALREADY_MOVED") {
        throw new AppError(409, "Order already updated by someone else");
      }
      throw err;
    }
    emitOrderUpdated(updated);
    return updated;
  },
};
