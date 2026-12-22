import "server-only";
import type { UserContext } from "./auth";
import { cartRows, validateCart } from "./commerce";
import { dishMatchKey } from "./catalog-browse";
import { allowsDish, sanitizeCatalogName } from "./guardrails";
import { prisma } from "./prisma";

export type SavingsNudge = { fromId: string; toId: string; fromName: string; toName: string; savings: number };
const words = (name: string) => new Set(dishMatchKey(name).split(/\W+/).filter((w) => w.length > 3));

export async function cartSavings(user: UserContext): Promise<SavingsNudge | null> {
  const rows = await cartRows(prisma, user.id);
  if (!rows.length) return null;
  validateCart(rows, user);
  const dishes = await prisma.dish.findMany({ where: { restaurantId: rows[0].restaurantId } });
  const candidates: (SavingsNudge & { match: number })[] = [];
  for (const row of rows) {
    const sourceWords = words(row.dish.name);
    for (const dish of dishes) {
      if (dish.id === row.dishId || dish.vegType !== row.dish.vegType || dish.price >= row.dish.price || !allowsDish(user, dish)) continue;
      const overlap = [...words(dish.name)].filter((word) => sourceWords.has(word)).length;
      const exact = dishMatchKey(dish.name) === dishMatchKey(row.dish.name);
      if (!exact && !overlap) continue;
      candidates.push({ fromId: row.dishId, toId: dish.id,
        fromName: sanitizeCatalogName(row.dish.name, "Dish " + row.dishId),
        toName: sanitizeCatalogName(dish.name, "Dish " + dish.id),
        savings: (row.dish.price - dish.price) * row.quantity, match: exact ? 2 : 1 });
    }
  }
  const best = candidates.sort((a, b) => b.match - a.match || b.savings - a.savings)[0];
  if (!best) return null;
  const { match: _match, ...nudge } = best;
  void _match;
  return nudge;
}
