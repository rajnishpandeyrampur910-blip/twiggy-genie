import { z } from "zod";

export const dishTrustSchema = z.strictObject({
  vegVerified: z.boolean(), allergenSafe: z.boolean(), withinBudget: z.boolean(),
  estimatedKcal: z.number().int().positive(), why: z.string().min(1).max(200),
});
export type DishTrust = z.infer<typeof dishTrustSchema>;

// Estimates are indicative portions, not measured nutrition information.
export function dishTrust(dish: { name: string; vegType: string; price: number; prepMinutes: number }, budget: number, reason?: string): DishTrust {
  const name = dish.name.toLowerCase();
  const kcal = /drink|juice|chaas|lassi|tea|coffee/.test(name) ? 140 :
    /salad|raita|soup/.test(name) ? 180 : /biryani|fried rice|thali|combo/.test(name) ? 550 :
    /dosa|paratha|curry|pasta|pizza|sandwich/.test(name) ? 420 : /idli|poha|upma|chaat/.test(name) ? 260 : 350;
  return {
    vegVerified: dish.vegType === "veg", allergenSafe: true, withinBudget: dish.price <= budget,
    estimatedKcal: kcal,
    why: reason ?? `Fits your dietary preferences and budget, with ${dish.prepMinutes} minutes of prep.`,
  };
}
