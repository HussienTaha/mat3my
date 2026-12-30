import { z } from "zod";

export const paySessionSchema = z.object({
  discountPercent: z.number().min(0).max(100).default(0),
  discountReason: z.string().trim().max(300).optional(),
  payments: z.array(z.object({
    method: z.enum(["CASH", "CARD"]),
    amountCents: z.number().int().positive(),
  })).min(1).max(5),
});

export const openShiftSchema = z.object({ openingCashCents: z.number().int().min(0) });
export const closeShiftSchema = z.object({ countedCashCents: z.number().int().min(0) });
export const settingsSchema = z.object({
  restaurantName: z.string().trim().min(1).max(80).optional(),
  taxPercent: z.number().int().min(0).max(100),
  servicePercent: z.number().int().min(0).max(100),
});
export const cancelInvoiceSchema = z.object({ reason: z.string().trim().min(1).max(300) });

export const payOrderSchema = z.object({ method: z.enum(["CASH", "CARD"]) });
