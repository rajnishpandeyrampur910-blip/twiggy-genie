import type { CatalogRestaurant, Dish } from "./ui-types";

export type FeaturedDish = Pick<Dish, "id" | "name" | "vegType" | "jainFriendly" | "price" | "prepMinutes" | "rating"> & {
  deliveryEtaMinutes: number | null;
};
export type StudioRestaurant = CatalogRestaurant & {
  featuredDishes: FeaturedDish[];
};
