import { z } from "zod";

export const comboItemInput = z.strictObject({ dishId: z.string().min(1).max(128), quantity: z.number().int().min(1).max(99) });
export const comboInput = z.strictObject({
  items: z.array(comboItemInput).min(1).max(12), maxTotal: z.number().int().positive().optional(),
});
export const groupJoinInput = comboItemInput.extend({ name: z.string().trim().min(1).max(60) });
export const groupEntry = comboItemInput.extend({ contributor: z.string().min(1).max(60) });
export const groupEntries = z.array(groupEntry).min(1).max(40);
export const groupBaseline = z.array(comboItemInput);

export type GroupEntry = z.infer<typeof groupEntry>;
export type GroupCartView = {
  restaurant: { id: string; name: string };
  items: { dishId: string; name: string; quantity: number; contributor: string; subtotal: number }[];
  menu: { id: string; name: string; price: number }[];
  total: number; expiresAt: string; closed: boolean; isOwner: boolean;
};
export const mealPlanSchema = z.strictObject({
  kind: z.enum(["group", "usual"]), restaurantId: z.string(), restaurantName: z.string(),
  items: z.array(z.strictObject({ dishId: z.string(), name: z.string(), quantity: z.number().int().positive(),
    unitPrice: z.number().int().positive(), subtotal: z.number().int().positive() })).min(1).max(12),
  total: z.number().int().positive(), people: z.number().int().positive(), perPerson: z.number().nonnegative(),
  budget: z.number().int().positive(),
});
export type MealPlan = z.infer<typeof mealPlanSchema>;
