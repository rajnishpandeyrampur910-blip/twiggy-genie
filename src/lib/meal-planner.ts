import "server-only";
import { z } from "zod";
import type { UserContext } from "./auth";
import { itemSchema } from "./commerce-schemas";
import { allowsDish, sanitizeCatalogName } from "./guardrails";
import type { MealPlan } from "./group-cart-types";
import { contextualScore, getMealContext } from "./meal-context";
import { prisma } from "./prisma";

const counts: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
export function groupRequest(text: string): { people?: number; budget?: number } | null {
  if (!/\b(party|group|friends|people|persons|guests)\b/i.test(text) ||
    !/\b(plan|combo|meal|order|food|for)\b/i.test(text)) return null;
  const people = text.match(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight)\s+(?:friends|people|persons|guests)\b/i)?.[1];
  const budget = text.match(/(?:₹\s*|\b(?:rs\.?|inr|budget(?:\s+of)?|under|up to)\s*)(\d{1,7})\b/i)?.[1];
  return { people: people ? counts[people.toLowerCase()] ?? Number(people) : undefined, budget: budget ? Number(budget) : undefined };
}

export async function planGroup(user: UserContext, people: number, requestedBudget?: number): Promise<MealPlan | null> {
  if (!Number.isInteger(people) || people < 1 || people > 12) return null;
  const budget = Math.min(requestedBudget ?? user.defaultBudget, user.defaultBudget);
  if (budget < people) return null;
  const context = await getMealContext(user.city);
  const restaurants = await prisma.restaurant.findMany({
    where: { city: user.city, isOpen: true }, include: { dishes: true }, orderBy: { id: "asc" },
  });
  let best: { plan: MealPlan; score: number } | null = null;
  for (const restaurant of restaurants) {
    const dishes = restaurant.dishes.filter((d) => allowsDish(user, d) && d.price <= budget)
      .map((d) => ({ ...d, score: d.rating * 2 + contextualScore(d.name, context) -
        (/drink|juice|lassi|water|coffee|tea|sweet|dessert/i.test(d.name) ? 8 : 0) }))
      .sort((a, b) => b.score - a.score || a.price - b.price);
    if (!dishes.length) continue;
    const minPrice = Math.min(...dishes.map((d) => d.price));
    if (minPrice * people > budget) continue;
    let remaining = budget, quality = 0;
    const chosen = new Map<string, { dish: typeof dishes[number]; quantity: number }>();
    for (let i = 0; i < people; i++) {
      const available = dishes.filter((d) => d.price <= remaining - minPrice * (people - i - 1));
      const dish = available.sort((a, b) => (b.score - (chosen.has(b.id) ? 2 : 0)) -
        (a.score - (chosen.has(a.id) ? 2 : 0)) || a.price - b.price)[0];
      if (!dish) break;
      const previous = chosen.get(dish.id);
      chosen.set(dish.id, { dish, quantity: (previous?.quantity ?? 0) + 1 });
      remaining -= dish.price; quality += dish.score;
    }
    if ([...chosen.values()].reduce((n, v) => n + v.quantity, 0) !== people) continue;
    const items = [...chosen.values()].map(({ dish, quantity }) => ({
      dishId: dish.id, name: sanitizeCatalogName(dish.name, "Dish " + dish.id),
      quantity, unitPrice: dish.price, subtotal: dish.price * quantity,
    }));
    const total = budget - remaining;
    const score = quality / people + chosen.size + restaurant.rating - total / budget;
    const plan: MealPlan = { kind: "group", restaurantId: restaurant.id,
      restaurantName: sanitizeCatalogName(restaurant.name, "Restaurant " + restaurant.id), items, total,
      people, perPerson: Math.round(total / people * 100) / 100, budget };
    if (!best || score > best.score) best = { plan, score };
  }
  return best?.plan ?? null;
}

export async function planUsual(user: UserContext): Promise<MealPlan | null> {
  const orders = await prisma.order.findMany({ where: { userId: user.id, status: { not: "CANCELLED" } },
    orderBy: { createdAt: "desc" }, take: 20 });
  const frequency = new Map<string, { restaurantId: string; items: z.infer<typeof itemSchema>[]; count: number }>();
  for (const order of orders) {
    const parsed = z.array(itemSchema).safeParse(order.itemsSnapshot);
    if (!parsed.success || !parsed.data.length) continue;
    const key = order.restaurantId + ":" + parsed.data.map((i) => i.dishId + "x" + i.quantity).sort().join(",");
    const existing = frequency.get(key);
    if (existing) existing.count++;
    else frequency.set(key, { restaurantId: order.restaurantId, items: parsed.data, count: 1 });
  }
  for (const entry of [...frequency.values()].sort((a, b) => b.count - a.count)) {
    const restaurant = await prisma.restaurant.findUnique({ where: { id: entry.restaurantId }, include: { dishes: true } });
    if (!restaurant?.isOpen || restaurant.city !== user.city) continue;
    const items: MealPlan["items"] = [];
    for (const old of entry.items) {
      const dish = restaurant.dishes.find((d) => d.id === old.dishId);
      if (!dish || !allowsDish(user, dish) || old.quantity > 99) break;
      items.push({ dishId: dish.id, name: sanitizeCatalogName(dish.name, "Dish " + dish.id),
        quantity: old.quantity, unitPrice: dish.price, subtotal: dish.price * old.quantity });
    }
    const total = items.reduce((n, i) => n + i.subtotal, 0);
    if (items.length !== entry.items.length || total > user.defaultBudget) continue;
    return { kind: "usual", restaurantId: restaurant.id, restaurantName: sanitizeCatalogName(restaurant.name, "Restaurant " + restaurant.id),
      items, total, people: 1, perPerson: total, budget: user.defaultBudget };
  }
  return null;
}
