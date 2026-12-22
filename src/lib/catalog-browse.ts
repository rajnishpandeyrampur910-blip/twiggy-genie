import type { Dish } from "./ui-types";

export type CatalogDishOffer = Pick<Dish, "id" | "name" | "vegType" | "jainFriendly" | "spiceLevel" |
  "allergens" | "price" | "prepMinutes" | "rating"> & {
  restaurant: { id: string; name: string; city: string; cuisine: string; rating: number; isOpen: boolean };
  deliveryEtaMinutes: number;
};

export type CatalogDishGroup = {
  key: string;
  name: string;
  offerCount: number;
  representative: CatalogDishOffer;
};
export type CatalogDishPage = { groups: CatalogDishGroup[]; total: number; page: number; pageSize: number; broadened?: boolean };
export type CatalogOfferList = { offers: CatalogDishOffer[] };
export type OfferSort = "rating" | "price" | "eta";

// The seed uses suffixes for variations of the same dish. Keep the full name on each offer.
export function dishDisplayName(name: string) {
  return name.normalize("NFKC").trim().replace(/\s*\((?:regular|special|combo|large|small|medium)\)\s*$/i, "").trim();
}

export function dishMatchKey(name: string) {
  return dishDisplayName(name).toLocaleLowerCase("en-IN").replace(/\s+/g, " ");
}

export function sortOffers(offers: CatalogDishOffer[], sort: OfferSort) {
  return [...offers].sort((a, b) => {
    const rating = b.restaurant.rating - a.restaurant.rating;
    const price = a.price - b.price;
    const eta = a.deliveryEtaMinutes - b.deliveryEtaMinutes;
    const primary = sort === "price" ? price || rating : sort === "eta" ? eta || rating || price : rating || price;
    return primary || eta || a.id.localeCompare(b.id);
  });
}

export function groupDishOffers(offers: CatalogDishOffer[]): CatalogDishGroup[] {
  const groups = new Map<string, CatalogDishGroup>();
  const restaurants = new Map<string, Set<string>>();
  for (const offer of offers) {
    const key = dishMatchKey(offer.name);
    const group = groups.get(key);
    if (!group) {
      groups.set(key, { key, name: dishDisplayName(offer.name), offerCount: 1, representative: offer });
      restaurants.set(key, new Set([offer.restaurant.id]));
    } else {
      const ids = restaurants.get(key)!;
      ids.add(offer.restaurant.id);
      group.offerCount = ids.size;
      const current = group.representative;
      if ((offer.restaurant.isOpen && !current.restaurant.isOpen) ||
        (offer.restaurant.isOpen === current.restaurant.isOpen &&
          (offer.price < current.price || (offer.price === current.price && offer.restaurant.rating > current.restaurant.rating)))) {
        group.representative = offer;
      }
    }
  }
  return [...groups.values()].sort((a, b) => b.offerCount - a.offerCount || a.name.localeCompare(b.name));
}

/** Show the lowest-priced matching variant per restaurant in comparisons. */
export function uniqueRestaurantOffers(offers: CatalogDishOffer[]) {
  const byRestaurant = new Map<string, CatalogDishOffer>();
  for (const offer of offers) {
    const current = byRestaurant.get(offer.restaurant.id);
    if (!current || offer.price < current.price || (offer.price === current.price && offer.deliveryEtaMinutes < current.deliveryEtaMinutes)) {
      byRestaurant.set(offer.restaurant.id, offer);
    }
  }
  return [...byRestaurant.values()];
}
