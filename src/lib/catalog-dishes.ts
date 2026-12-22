import "server-only";
import { z } from "zod";
import { resolveOptionalUser, type UserContext } from "./auth";
import { dishMatchKey, groupDishOffers, sortOffers, uniqueRestaurantOffers, type CatalogDishOffer } from "./catalog-browse";
import { allowsDish, parseAllergens, sanitizeCatalogName } from "./guardrails";
import { canonicalCity, cityCoordinates, deliveryEtaMinutes } from "./geo";
import { prisma } from "./prisma";
import { parseCatalogSearchScope, type CatalogSearchScope } from "./catalog-search-scope";

const filters = {
  city: z.string().trim().min(1).max(100).optional(),
  cuisine: z.string().trim().min(1).max(100).optional(),
  vegType: z.enum(["veg", "egg", "nonveg"]).optional(),
};
export const dishBrowseQuery = z.object({
  ...filters, q: z.string().trim().max(100).optional(),
  fallback: z.literal("1").optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export const dishCompareQuery = z.object({
  ...filters, key: z.string().trim().min(1).max(200),
  sort: z.enum(["rating", "price", "eta"]).default("rating"),
});
type Filters = z.infer<typeof dishCompareQuery> | z.infer<typeof dishBrowseQuery>;

export async function catalogViewer(request: Request) {
  const user = await resolveOptionalUser(request);
  const scope = parseCatalogSearchScope(request.headers.get("x-genie-search-scope"));
  return { user, scope };
}

async function findOffers(filter: Filters, user: UserContext | null, scope: CatalogSearchScope | null): Promise<CatalogDishOffer[]> {
  const city = filter.city ? canonicalCity(filter.city) : undefined;
  const dishes = await prisma.dish.findMany({
    where: {
      ...(city ? { restaurant: { city } } : {}),
      ...(filter.vegType ? { vegType: filter.vegType } : {}),
    },
    include: { restaurant: { select: {
      id: true, name: true, city: true, cuisine: true, rating: true, isOpen: true, lat: true, lng: true,
    } } },
    orderBy: { id: "asc" },
  });
  const cuisine = filter.cuisine?.toLowerCase();
  return dishes.filter((dish) => (!cuisine || dish.restaurant.cuisine.toLowerCase() === cuisine) &&
    (!user || allowsDish(user, dish)) &&
    (!scope || (dish.restaurant.isOpen && allowsDish({ diet: scope.diet, allergens: JSON.stringify(scope.allergens) }, dish) &&
      dish.price <= scope.defaultBudget && (!user || dish.price <= user.defaultBudget)))).map((dish) => {
    const r = dish.restaurant;
    // Guests see an estimate from the selected city's center. Members use their profile coordinates.
    const origin = user ?? cityCoordinates[r.city] ?? r;
    return {
      id: dish.id, name: sanitizeCatalogName(dish.name, "Dish " + dish.id), vegType: dish.vegType, jainFriendly: dish.jainFriendly,
      spiceLevel: dish.spiceLevel, allergens: parseAllergens(dish.allergens), price: dish.price,
      prepMinutes: dish.prepMinutes, rating: dish.rating,
      restaurant: { id: r.id, name: sanitizeCatalogName(r.name, "Restaurant " + r.id), city: r.city,
        cuisine: sanitizeCatalogName(r.cuisine, "Cuisine"), rating: r.rating, isOpen: r.isOpen },
      deliveryEtaMinutes: deliveryEtaMinutes(dish.prepMinutes, origin, r),
    };
  });
}

export async function browseDishes(filter: z.infer<typeof dishBrowseQuery>, viewer: Awaited<ReturnType<typeof catalogViewer>>) {
  const { user, scope } = viewer;
  const query = filter.q?.toLowerCase();
  const terms = filter.fallback && query === "meals" ? [] : query?.split(/\s+/).filter(Boolean) ?? [];
  const available = await findOffers(filter, user, scope);
  const matches = (offer: CatalogDishOffer) => {
    const searchable = [offer.name, offer.restaurant.name, offer.restaurant.cuisine].join(" ").toLowerCase();
    return terms.filter((term) => searchable.includes(term)).length;
  };
  let offers = available.filter((offer) => matches(offer) === terms.length);
  const broadened = Boolean(filter.fallback && terms.length && !offers.length);
  if (broadened) {
    offers = available.filter((offer) => offer.restaurant.isOpen)
      .sort((a, b) => matches(b) - matches(a) || b.rating - a.rating || a.price - b.price);
  }
  const groups = groupDishOffers(offers);
  if (broadened) groups.sort((a, b) => matches(b.representative) - matches(a.representative) ||
    b.representative.rating - a.representative.rating || a.representative.price - b.representative.price);
  const pageSize = 20;
  return { groups: groups.slice((filter.page - 1) * pageSize, filter.page * pageSize),
    total: groups.length, page: filter.page, pageSize, broadened };
}

export async function compareDishes(filter: z.infer<typeof dishCompareQuery>, viewer: Awaited<ReturnType<typeof catalogViewer>>) {
  const { user, scope } = viewer;
  const key = dishMatchKey(filter.key);
  const offers = (await findOffers(filter, user, scope)).filter((offer) => dishMatchKey(offer.name) === key);
  return { offers: sortOffers(uniqueRestaurantOffers(offers), filter.sort) };
}
