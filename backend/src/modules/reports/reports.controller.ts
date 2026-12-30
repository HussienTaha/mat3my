import type { Response } from "express";
import { prisma } from "../../DB/prisma.js";
import type { AuthRequest } from "../../utils/request.types.js";

function range(req: AuthRequest) {
  const today = new Date().toISOString().slice(0, 10);
  const from = typeof req.query.from === "string" ? req.query.from : today;
  const to = typeof req.query.to === "string" ? req.query.to : today;
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  end.setDate(end.getDate() + 1);
  return { from, to, start, end };
}

export async function reportSummary(req: AuthRequest, res: Response) {
  const { from, to, start, end } = range(req);
  const invoices = await prisma.invoice.findMany({
    where: { status: "PAID", createdAt: { gte: start, lt: end } },
    include: { payments: true },
    orderBy: { createdAt: "asc" },
  });
  const orders = await prisma.order.findMany({
    where: { status: { not: "CANCELLED" }, createdAt: { gte: start, lt: end } },
    include: { items: true },
  });
  const items = await prisma.menuItem.findMany({
    where: { isArchived: false },
    include: { ingredients: { include: { ingredient: true } } },
  });

  const totalCents = invoices.reduce((s, i) => s + i.totalCents, 0);
  const byDay = new Map<string, number>();
  const byHour = new Array(24).fill(0) as number[];
  for (const inv of invoices) {
    const day = inv.createdAt.toISOString().slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + inv.totalCents);
    byHour[inv.createdAt.getHours()] += inv.totalCents;
  }
  const top = new Map<string, { name: string; qty: number; revenueCents: number }>();
  for (const order of orders) {
    for (const line of order.items) {
      const row = top.get(line.nameSnapshot) ?? { name: line.nameSnapshot, qty: 0, revenueCents: 0 };
      row.qty += line.quantity;
      row.revenueCents += line.priceCents * line.quantity;
      top.set(line.nameSnapshot, row);
    }
  }
  const costs = items.map((item) => {
    const costCents = item.ingredients
      .filter((l) => l.isDefault)
      .reduce((s, l) => s + l.recipeQty * l.ingredient.costCents, 0);
    return { id: item.id, name: item.name, priceCents: item.priceCents, costCents };
  });

  res.json({
    success: true,
    data: {
      from, to,
      invoiceCount: invoices.length,
      totalCents,
      averageCents: invoices.length ? Math.round(totalCents / invoices.length) : 0,
      subtotalCents: invoices.reduce((s, i) => s + i.subtotalCents, 0),
      discountCents: invoices.reduce((s, i) => s + i.discountCents, 0),
      taxCents: invoices.reduce((s, i) => s + i.taxCents, 0),
      serviceCents: invoices.reduce((s, i) => s + i.serviceCents, 0),
      cashCents: invoices.flatMap((i) => i.payments).filter((p) => p.method === "CASH" && p.status === "COMPLETED").reduce((s, p) => s + p.amountCents, 0),
      cardCents: invoices.flatMap((i) => i.payments).filter((p) => p.method === "CARD" && p.status === "COMPLETED").reduce((s, p) => s + p.amountCents, 0),
      channels: {
        hall: { invoiceCount: invoices.filter((i) => (i.channel ?? "HALL") === "HALL").length, totalCents: invoices.filter((i) => (i.channel ?? "HALL") === "HALL").reduce((s, i) => s + i.totalCents, 0) },
        delivery: { invoiceCount: invoices.filter((i) => i.channel === "DELIVERY_TAKEAWAY").length, totalCents: invoices.filter((i) => i.channel === "DELIVERY_TAKEAWAY").reduce((s, i) => s + i.totalCents, 0) },
      },
      byDay: [...byDay].map(([day, cents]) => ({ day, totalCents: cents })),
      byHour: byHour.map((cents, hour) => ({ hour, totalCents: cents })),
      topItems: [...top.values()].sort((a, b) => b.qty - a.qty).slice(0, 10),
      costs,
      invoices: invoices.map((i) => ({
        id: i.id, tableId: i.tableId, totalCents: i.totalCents, createdAt: i.createdAt,
        methods: i.payments.filter((p) => p.status === "COMPLETED").map((p) => p.method),
      })),
    },
  });
}
