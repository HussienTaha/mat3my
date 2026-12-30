import { z } from "zod";

export const roleSchema = z.enum(["ADMIN", "MANAGER", "CASHIER", "WAITER", "KITCHEN"]);
export const permissionSchema = z.enum([
  "dashboard", "menu", "tables", "orders", "cashier",
  "accounts", "inventory", "reports", "settings", "kitchen", "staff", "delivery",
]);

export const createUserSchema = z.object({
  username: z.string().trim().min(3).max(50).regex(/^[a-zA-Z0-9_.-]+$/),
  name: z.string().trim().min(2).max(100),
  email: z.string().email().optional(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(8).max(200),
  pin: z.string().regex(/^\d{4}$/).optional(),
  role: roleSchema,
  permissions: z.array(permissionSchema).max(12).optional(),
});
export type CreateUserDto = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().email().nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  role: roleSchema.optional(),
  isActive: z.boolean().optional(),
  permissions: z.array(permissionSchema).max(12).optional(),
}).refine((v) => Object.keys(v).length > 0, "Nothing to update");
export type UpdateUserDto = z.infer<typeof updateUserSchema>;

export const resetPasswordSchema = z.object({ password: z.string().min(8).max(200) });
export const resetPinSchema = z.object({ pin: z.string().regex(/^\d{4}$/) });
