import { z } from "zod";

export const updateIngredientStockSchema = z.object({
  unit: z.enum(["gram", "ml", "piece"]).optional(),
  minQty: z.number().int().min(0).max(1000000).optional(),
  costCents: z.number().int().min(0).optional(),
});
export const adjustStockSchema = z.object({
  deltaQty: z.number().int().min(-1000000).max(1000000).refine((v) => v !== 0, "Quantity cannot be zero"),
  reason: z.enum(["RECEIVE", "WASTE", "ADJUST"]),
  note: z.string().trim().max(300).optional(),
});
