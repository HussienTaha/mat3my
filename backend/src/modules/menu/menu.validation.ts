import { z } from "zod";

const translations = z.record(z.enum(["en", "ru", "de", "it"]), z.string().trim().max(120)).optional();

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  nameTranslations: translations,
  sortOrder: z.number().int().min(0).default(0),
});
export const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  nameTranslations: translations,
  sortOrder: z.number().int().min(0).optional(),
  isArchived: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const createItemSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  nameTranslations: translations,
  description: z.string().trim().max(500).optional(),
  priceCents: z.number().int().min(0),
  imageUrl: z.string().url().optional(),
  sortOrder: z.number().int().min(0).default(0),
});
export type CreateItemDto = z.infer<typeof createItemSchema>;

export const updateItemSchema = z.object({
  categoryId: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  nameTranslations: translations,
  description: z.string().trim().max(500).nullable().optional(),
  priceCents: z.number().int().min(0).optional(),
  imageUrl: z.string().url().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
  isAvailable: z.boolean().optional(),
  isArchived: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, "Nothing to update");
export type UpdateItemDto = z.infer<typeof updateItemSchema>;

export const createIngredientSchema = z.object({ name: z.string().trim().min(2).max(80), nameTranslations: translations });
export const updateIngredientSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  nameTranslations: translations,
  isArchived: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const setItemIngredientsSchema = z.object({
  ingredients: z.array(z.object({
    ingredientId: z.number().int().positive(),
    isDefault: z.boolean(),
    isRemovable: z.boolean().default(true),
    extraPriceCents: z.number().int().min(0).default(0),
    recipeQty: z.number().int().min(0).default(1),
  })).max(50),
});
export type SetItemIngredientsDto = z.infer<typeof setItemIngredientsSchema>;
