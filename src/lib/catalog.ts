import "server-only";
import { prisma } from "./prisma";
import { parseAllergens, sanitizeCatalogName, sanitizeDescription, sanitizeDishDescription } from "./guardrails";
import { CommerceError } from "./errors";

export async function listCatalog() {
  const restaurants = await prisma.restaurant.findMany({
    orderBy: { id: "asc" },
    select: { id: true, name: true, city: true, cuisine: true, description: true, rating: true, priceBand: true, isOpen: true },
  });
  return restaurants.map((r) => ({ ...r, name: sanitizeCatalogName(r.name, "Restaurant " + r.id),
    cuisine: sanitizeCatalogName(r.cuisine, "Cuisine"), description: sanitizeDescription(r.description) }));
}

export async function catalogMenu(id: string) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id }, include: { dishes: { orderBy: { id: "asc" } } },
  });
  if (!restaurant) throw new CommerceError(404, "RESTAURANT_NOT_FOUND", "Restaurant not found.");
  return {
    restaurant: { id: restaurant.id, name: sanitizeCatalogName(restaurant.name, "Restaurant " + restaurant.id) },
    dishes: restaurant.dishes.map(({ description, ...d }) => {
      const safeDescription = sanitizeDishDescription(description);
      return { ...d, name: sanitizeCatalogName(d.name, "Dish " + d.id), allergens: parseAllergens(d.allergens),
        ...(safeDescription ? { description: safeDescription } : {}) };
    }),
  };
}

export type CatalogRestaurant = Awaited<ReturnType<typeof listCatalog>>[number];
export type CatalogMenu = Awaited<ReturnType<typeof catalogMenu>>;
