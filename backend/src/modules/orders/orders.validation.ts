import { z } from "zod";

export const createOrderSchema = z.object({
  items: z.array(z.object({
    menuItemId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(50).default(1),
    note: z.string().trim().max(300).optional(),
    removedIngredientIds: z.array(z.number().int().positive()).max(50).default([]),
    extraIngredientIds: z.array(z.number().int().positive()).max(50).default([]),
  })).min(1).max(50),
  note: z.string().trim().max(500).optional(),
  sessionCode: z.string().trim().regex(/^\d{4}$/).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["NEW", "PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"]),
  cancelReason: z.string().trim().max(300).optional(),
});
