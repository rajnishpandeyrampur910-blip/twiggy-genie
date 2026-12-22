"use client";

import { DEFAULT_DISH_IMAGE, getDishImageUrl } from "@/lib/dishImages";

export function FoodPhoto({ name, cuisine, category, className = "" }: {
  name: string; cuisine?: string; category?: string; className?: string;
}) {
  return <img className={`food-photo ${className}`} src={getDishImageUrl(name, cuisine, category)}
    alt="" loading="lazy" decoding="async" onError={(event) => {
      const image = event.currentTarget;
      if (!image.src.endsWith(DEFAULT_DISH_IMAGE)) image.src = DEFAULT_DISH_IMAGE;
    }} />;
}
