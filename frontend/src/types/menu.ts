export type NameTranslations = Partial<Record<"en" | "ru" | "de" | "it", string>>;
export interface Category { id: number; name: string; nameTranslations?: NameTranslations; sortOrder: number; isArchived: boolean }
export interface Ingredient {
  id: number; name: string; nameTranslations?: NameTranslations; isArchived: boolean;
  unit?: string; stockQty?: number; minQty?: number; costCents?: number;
}
export interface ItemIngredient {
  id: number; ingredientId: number; isDefault: boolean;
  isRemovable: boolean; extraPriceCents: number; recipeQty?: number;
  ingredient: { id: number; name: string; nameTranslations?: NameTranslations };
}
export interface MenuItem {
  id: number; categoryId: number; name: string; nameTranslations?: NameTranslations; description: string | null;
  priceCents: number; imageUrl: string | null; isAvailable: boolean;
  isArchived: boolean; sortOrder: number;
  category: { id: number; name: string; nameTranslations?: NameTranslations };
  ingredients: ItemIngredient[];
  orderedToday?: number;
  orderedThisWeek?: number;
  orderedThisMonth?: number;
  isBestSeller?: boolean;
}
export const egp = (cents: number) => `${(cents / 100).toFixed(2)} ج.م`;
