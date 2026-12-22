import "server-only";
import type { UserContext } from "./auth";
import { cityCoordinates, deliveryEtaMinutes } from "./geo";
import { allowsDish, sanitizeCatalogName, sanitizeDescription } from "./guardrails";
import { prisma } from "./prisma";
import type { StudioRestaurant } from "./studio-catalog-types";

// Keep the cards consistent with the user's preferences without changing the catalog API.
export async function listStudioRestaurants(user: UserContext): Promise<StudioRestaurant[]> {
  const restaurants = await prisma.restaurant.findMany({
    orderBy: { id: "asc" },
    select: {
      id: true, name: true, city: true, cuisine: true, description: true, rating: true,
      priceBand: true, isOpen: true, lat: true, lng: true,
      dishes: { orderBy: [{ rating: "desc" }, { price: "asc" }, { id: "asc" }], select: {
        id: true, name: true, vegType: true, jainFriendly: true, allergens: true,
        price: true, prepMinutes: true, rating: true,
      } },
    },
  });
  return restaurants.map((restaurant) => {
    const origin = restaurant.city === user.city ? user : cityCoordinates[restaurant.city];
    const counts = { veg: 0, egg: 0, nonveg: 0 };
    const featuredDishes = restaurant.dishes
      .filter((dish) => allowsDish(user, dish) && dish.price <= user.defaultBudget && counts[dish.vegType]++ < 3)
      .map(({ allergens: _allergens, ...dish }) => ({ ...dish, name: sanitizeCatalogName(dish.name, "Dish " + dish.id),
        deliveryEtaMinutes: origin ? deliveryEtaMinutes(dish.prepMinutes, origin, restaurant) : null }));
    return {
      id: restaurant.id, name: sanitizeCatalogName(restaurant.name, "Restaurant " + restaurant.id),
      city: restaurant.city, cuisine: sanitizeCatalogName(restaurant.cuisine, "Cuisine"),
      description: sanitizeDescription(restaurant.description), rating: restaurant.rating,
      priceBand: restaurant.priceBand, isOpen: restaurant.isOpen, featuredDishes,
    };
  });
}
