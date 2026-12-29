import { z } from "zod";

export const createTableSchema = z.object({
  number: z.number().int().positive(),
  name: z.string().trim().max(60).optional(),
  capacity: z.number().int().min(1).max(50).default(4),
});
export const bulkCreateSchema = z.object({
  count: z.number().int().min(1).max(100),
  capacity: z.number().int().min(1).max(50).default(4),
});
export const updateTableSchema = z.object({
  name: z.string().trim().max(60).nullable().optional(),
  capacity: z.number().int().min(1).max(50).optional(),
  status: z.enum(["AVAILABLE", "OCCUPIED", "RESERVED", "OUT_OF_SERVICE"]).optional(),
  isArchived: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, "Nothing to update");
