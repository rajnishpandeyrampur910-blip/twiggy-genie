"use client";

import { useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import type { StudioRestaurant } from "@/lib/studio-catalog-types";
import { DishDietBadge, DishRating } from "./DishBadges";
import { FoodPhoto } from "./FoodPhoto";
import { Icon } from "./Icon";

export function RestaurantCard({ restaurant, workspace, onOpen, vegType }: {
  restaurant: StudioRestaurant; workspace: Workspace; onOpen: () => void; vegType: string;
}) {
  const [added, setAdded] = useState(false);
  const [featured, ...others] = restaurant.featuredDishes.filter((dish) => !vegType || dish.vegType === vegType).slice(0, 3);
  const eta = featured?.deliveryEtaMinutes ?? null;
  return <article className="restaurant-card">
    <button className="restaurant-photo-button" onClick={onOpen} aria-label={`Open ${restaurant.name} menu`}>
      <FoodPhoto name={featured?.name ?? ""} cuisine={restaurant.cuisine} />
      {!restaurant.isOpen && <span className="photo-status">Closed</span>}
    </button>
    <div className="restaurant-card-body">
      <div className="restaurant-card-title">
        <button className="restaurant-name" onClick={onOpen}>{restaurant.name}</button>
        <DishRating rating={restaurant.rating} label="Restaurant rating" />
      </div>
      <p className="restaurant-subtitle">{restaurant.cuisine} · {restaurant.city}</p>
      <div className="restaurant-card-tags">
        <span className={restaurant.isOpen ? "open-label" : "closed-label"}>{restaurant.isOpen ? "Open" : "Closed"}</span>
        {eta !== null && <span><Icon name="clock" /> {eta}–{eta + 5} mins</span>}
        <span>{restaurant.cuisine}</span>
      </div>
      {featured ? <div className="featured-dish">
        <FoodPhoto name={featured.name} cuisine={restaurant.cuisine} />
        <div className="featured-dish-info"><strong>{featured.name}</strong>
          <div><DishDietBadge type={featured.vegType} /><span>₹{featured.price}</span></div></div>
        <button className="catalog-add" disabled={workspace.busy || !restaurant.isOpen} aria-label={`Add ${featured.name}`}
          onClick={async () => { if (await workspace.addDish(featured.id)) setAdded(true); }}>
          {added ? <><Icon name="check" /> Added</> : "+ ADD"}</button>
      </div> : <p className="catalog-dish-meta">No dishes match your preferences and budget.</p>}
      {!!others.length && <p className="secondary-dishes">{others.map((dish) => `${dish.name} ₹${dish.price}`).join(" · ")}</p>}
    </div>
  </article>;
}
