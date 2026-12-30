import { auditLogRepository } from "../../DB/repositories/auditLog.repository.js";
import { paymentRepository } from "../../DB/repositories/payment.repository.js";
import { tableRepository } from "../../DB/repositories/table.repository.js";
import { AppError } from "../../utils/AppError.js";
import type { AuthUser } from "../../utils/request.types.js";
import type { z } from "zod";
import type { paySessionSchema } from "./payments.validation.js";

type PayDto = z.infer<typeof paySessionSchema>;

export function computeBill(subtotalCents: number, discountPercent: number, taxPercent: number, servicePercent: number) {
  const discountCents = Math.round((subtotalCents * discountPercent) / 100);
  const afterDiscount = subtotalCents - discountCents;
  const taxCents = Math.round((afterDiscount * taxPercent) / 100);
  const serviceCents = Math.round((afterDiscount * servicePercent) / 100);
  return {
    subtotalCents, discountCents, taxCents, serviceCents,
    totalCents: afterDiscount + taxCents + serviceCents,
  };
}

export const paymentsService = {
  settings: () => paymentRepository.settings(),
  updateSettings: (data: { taxPercent: number; servicePercent: number; restaurantName?: string; logoUrl?: string }) =>
    paymentRepository.updateSettings(data),
  listInvoices: (page: number, limit: number) => paymentRepository.listInvoices(page, limit),

  async bill(tableId: number) {
    const table = await tableRepository.findById(tableId);
    if (!table) throw new AppError(404, "Table not found");
    const session = table.sessions[0];
    if (!session) throw new AppError(409, "Table has no open session");
    const [orders, settings] = await Promise.all([
      paymentRepository.sessionBill(session.id),
      paymentRepository.settings(),
    ]);
    const subtotalCents = orders.reduce((sum, o) => sum + o.totalCents, 0);
    return {
      table: { id: table.id, number: table.number },
      sessionId: session.id,
      orders,
      settings,
      ...computeBill(subtotalCents, 0, settings.taxPercent, settings.servicePercent),
    };
  },

  async pay(actor: AuthUser, tableId: number, dto: PayDto) {
    if (dto.discountPercent > 10 && actor.role === "CASHIER") {
      throw new AppError(403, "Discount above 10% needs a manager");
    }
    if (dto.discountPercent > 0 && !dto.discountReason) {
      throw new AppError(400, "Discount reason is required");
    }
    const bill = await this.bill(tableId);
    if (bill.orders.length === 0 || bill.subtotalCents <= 0) {
      throw new AppError(400, "No orders on this table yet");
    }
    const pending = bill.orders.filter((o) => ["NEW", "PREPARING", "READY"].includes(o.status));
    if (pending.length > 0) {
      throw new AppError(409, "Orders still in kitchen, wait until served");
    }
    const totals = computeBill(bill.subtotalCents, dto.discountPercent, bill.settings.taxPercent, bill.settings.servicePercent);
    const paid = dto.payments.reduce((sum, p) => sum + p.amountCents, 0);
    if (paid !== totals.totalCents) throw new AppError(400, "Payments must equal the invoice total");
    const shift = await paymentRepository.openShiftFor(actor.id);
    let invoice;
    try {
      invoice = await paymentRepository.paySession({
        sessionId: bill.sessionId, tableId, ...totals,
        shiftId: shift?.id, payments: dto.payments,
      });
    } catch (err) {
      if (err instanceof Error && err.message === "SESSION_ALREADY_CLOSED") {
        throw new AppError(409, "Session already closed or paid");
      }
      throw err;
    }
    if (dto.discountPercent > 0) {
      await auditLogRepository.create(actor.id, "INVOICE_DISCOUNT", "Invoice", invoice.id, {
        discountPercent: dto.discountPercent, reason: dto.discountReason,
      });
    }
    return invoice;
  },

  async payOrder(actor: AuthUser, orderId: number, method: "CASH" | "CARD") {
    const order = await paymentRepository.orderById(orderId);
    if (!order) throw new AppError(404, "Order not found");
    if (order.type === "DINE_IN") throw new AppError(400, "Hall orders are paid from the cashier screen");
    if (order.status === "CANCELLED") throw new AppError(409, "Order is cancelled");
    if (await paymentRepository.invoiceForOrder(orderId)) throw new AppError(409, "Order already paid");
    const shift = await paymentRepository.openShiftFor(actor.id);
    try {
      return await paymentRepository.payOrder({
        orderId, subtotalCents: order.totalCents - order.deliveryFeeCents,
        deliveryFeeCents: order.deliveryFeeCents, totalCents: order.totalCents,
        shiftId: shift?.id, method,
      });
    } catch {
      throw new AppError(409, "Order already paid");
    }
  },

  async dailyAccounts(date: string) {
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    const invoices = await paymentRepository.invoicesBetween(start, end);
    const paid = invoices.filter((i) => i.status === "PAID");
    const sum = (fn: (i: (typeof paid)[number]) => number) => paid.reduce((s, i) => s + fn(i), 0);
    const cashCents = paid.flatMap((i) => i.payments).filter((p) => p.method === "CASH" && p.status === "COMPLETED").reduce((s, p) => s + p.amountCents, 0);
    const cardCents = paid.flatMap((i) => i.payments).filter((p) => p.method === "CARD" && p.status === "COMPLETED").reduce((s, p) => s + p.amountCents, 0);
    const channelStats = (channel: string) => {
      const list = invoices.filter((i) => (i.channel ?? "HALL") === channel);
      const paidList = list.filter((i) => i.status === "PAID");
      const csum = (fn: (i: (typeof paidList)[number]) => number) => paidList.reduce((x, i) => x + fn(i), 0);
      const pays = paidList.flatMap((i) => i.payments).filter((x) => x.status === "COMPLETED");
      return {
        invoiceCount: paidList.length, cancelledCount: list.length - paidList.length,
        subtotalCents: csum((i) => i.subtotalCents), discountCents: csum((i) => i.discountCents),
        taxCents: csum((i) => i.taxCents), serviceCents: csum((i) => i.serviceCents),
        deliveryFeeCents: csum((i) => i.deliveryFeeCents ?? 0),
        totalCents: csum((i) => i.totalCents),
        cashCents: pays.filter((x) => x.method === "CASH").reduce((x, y) => x + y.amountCents, 0),
        cardCents: pays.filter((x) => x.method === "CARD").reduce((x, y) => x + y.amountCents, 0),
        invoices: list,
      };
    };
    return {
      date,
      channels: { hall: channelStats("HALL"), delivery: channelStats("DELIVERY_TAKEAWAY") },
      invoiceCount: paid.length,
      cancelledCount: invoices.length - paid.length,
      subtotalCents: sum((i) => i.subtotalCents),
      discountCents: sum((i) => i.discountCents),
      taxCents: sum((i) => i.taxCents),
      serviceCents: sum((i) => i.serviceCents),
      totalCents: sum((i) => i.totalCents),
      cashCents, cardCents,
      invoices,
    };
  },

  async openShift(actor: AuthUser, openingCashCents: number) {
    if (await paymentRepository.openShiftFor(actor.id)) throw new AppError(409, "You already have an open shift");
    return paymentRepository.createShift(actor.id, openingCashCents);
  },
  currentShift: (actor: AuthUser) => paymentRepository.openShiftFor(actor.id),
  async closeShift(actor: AuthUser, countedCashCents: number) {
    const shift = await paymentRepository.openShiftFor(actor.id);
    if (!shift) throw new AppError(409, "No open shift");
    return paymentRepository.closeShift(shift.id, countedCashCents);
  },
  async cancelInvoice(actor: AuthUser, id: number, reason: string) {
    const invoice = await paymentRepository.cancelInvoice(id, reason);
    await auditLogRepository.create(actor.id, "INVOICE_CANCELLED", "Invoice", id, { reason });
    return invoice;
  },
};
