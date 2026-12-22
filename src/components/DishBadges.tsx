import type { Dish } from "@/lib/ui-types";
import { Icon } from "./Icon";

export function DishDietBadge({ type }: { type: Dish["vegType"] }) {
  const label = type === "veg" ? "Veg" : type === "egg" ? "Egg" : "Non-veg";
  return <span className={`dish-diet-badge ${type}`}>
    <span className="diet-mark" aria-hidden="true"><span /></span>{label}
  </span>;
}

export function DishRating({ rating, label = "Dish rating" }: { rating: number; label?: string }) {
  return <span className="dish-rating" aria-label={`${label}: ${rating.toFixed(1)} out of 5`}>
    <Icon name="star" />{rating.toFixed(1)}
  </span>;
}
