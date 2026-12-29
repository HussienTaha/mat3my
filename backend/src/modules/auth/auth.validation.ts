import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(3).max(50),
  password: z.string().min(1).max(200),
});
export type LoginDto = z.infer<typeof loginSchema>;

export const pinLoginSchema = z.object({
  username: z.string().trim().min(3).max(50),
  pin: z.string().regex(/^\d{4}$/, "PIN must be 4 digits"),
});
export type PinLoginDto = z.infer<typeof pinLoginSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(200),
});
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
