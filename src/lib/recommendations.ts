import "server-only";
import type { UserContext } from "./auth";
import type { Recommendation } from "./chat-protocol";
import { dishTrust } from "./dish-trust";
import { CommerceError } from "./errors";
import { enforceBudget, enforceDish, enforceOpen, sanitizeCatalogName } from "./guardrails";
import { prisma } from "./prisma";

export async function recommendDishes(user: UserContext, ids: string[]): Promise<{ recommendations: Recommendation[] }> {
  const dishes = await prisma.dish.findMany({ where: { id: { in: ids } }, include: { restaurant: true } });
  if (dishes.length !== new Set(ids).size) throw new CommerceError(404, "DISH_NOT_FOUND", "A dish was not found.");
  const recommendations = dishes.map((dish) => {
    enforceOpen(dish.restaurant); enforceDish(user, dish); enforceBudget(dish.price, user);
    const name = sanitizeCatalogName(dish.name, "Dish " + dish.id);
    return { dishId: dish.id, name, restaurantId: dish.restaurantId,
      restaurantName: sanitizeCatalogName(dish.restaurant.name, "Restaurant " + dish.restaurantId),
      cuisine: sanitizeCatalogName(dish.restaurant.cuisine, "Cuisine"), price: dish.price, prepMinutes: dish.prepMinutes,
      rating: dish.rating, vegType: dish.vegType, canAdd: dish.restaurant.city === user.city,
      trust: dishTrust({ ...dish, name }, user.defaultBudget) };
  });
  return { recommendations };
}
