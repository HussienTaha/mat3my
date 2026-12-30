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
  status: z.enum(["NEW", "PREPARING", "READY", "OUT_FOR_DELIVERY", "SERVED", "COMPLETED", "CANCELLED"]),
  cancelReason: z.string().trim().max(300).optional(),
});

const staffItemSchema = z.object({
  menuItemId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(50).default(1),
  note: z.string().trim().max(300).optional(),
  removedIngredientIds: z.array(z.number().int().positive()).max(50).default([]),
  extraIngredientIds: z.array(z.number().int().positive()).max(50).default([]),
  extraPriceOverrides: z.array(z.object({
    ingredientId: z.number().int().positive(),
    priceCents: z.number().int().min(0).max(100000),
  })).max(50).default([]),
  customExtras: z.array(z.object({
    name: z.string().trim().min(1).max(100),
    priceCents: z.number().int().min(0).max(100000),
  })).max(20).default([]),
});

export const createStaffOrderSchema = createOrderSchema.omit({ sessionCode: true, items: true }).extend({
  items: z.array(staffItemSchema).min(1).max(50),
  type: z.enum(["TAKEAWAY", "DELIVERY"]),
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z.string().trim().min(5).max(30),
  customerAddress: z.string().trim().max(300).optional(),
  deliveryFeeCents: z.number().int().min(0).max(100000).default(0),
}).refine((v) => v.type !== "DELIVERY" || (v.customerAddress && v.customerAddress.length >= 5), {
  message: "Delivery address is required", path: ["customerAddress"],
});
