"use client";

import { useState } from "react";
import type { Recommendation } from "@/lib/ui-types";
import { Icon } from "./Icon";
import type { Workspace } from "@/hooks/useWorkspace";
import { WishlistButton } from "./WishlistButton";
import { DishDietBadge, DishRating } from "./DishBadges";
import { FoodPhoto } from "./FoodPhoto";

export function RecommendationCard({ recommendation: r, busy, onAdd, workspace }: {
  recommendation: Recommendation; busy: boolean; onAdd: (dishId: string) => Promise<unknown>;
  workspace: Workspace;
}) {
  const [added, setAdded] = useState(false);
  return <div className="recommendation-card dish-card">
    <FoodPhoto name={r.name} cuisine={r.cuisine} />
    <div className="recommendation-heading"><strong>{r.name}</strong><strong>₹{r.price}</strong></div>
    <p>{r.restaurantName} · {r.cuisine}</p>
    <div className="dish-badge-row">{r.vegType && <DishDietBadge type={r.vegType} />}<DishRating rating={r.rating} /></div>
    {r.trust && <>
      <div className="trust-badges">
        <span>{r.trust.vegVerified ? "Veg Verified" : "Diet Verified"}</span>
        {r.trust.allergenSafe && <span title="Based on the catalog’s listed allergens">Allergen Safe</span>}
        {r.trust.withinBudget && <span>Within Budget</span>}
      </div>
      <p className="trust-note">Estimated {r.trust.estimatedKcal} kcal per serving</p>
      <p className="trust-why"><strong>Why Genie picked this</strong> · {r.trust.why}</p>
    </>}
    <div className="recommendation-footer">
      <span><Icon name="clock" /> {r.prepMinutes} min prep</span>
      <button className="button button-primary" disabled={busy || !r.canAdd} onClick={async () => {
        if (await onAdd(r.dishId)) setAdded(true);
      }}>{!r.canAdd ? "Outside your city" : added ? "Add again" : "Add to cart"}</button>
    </div>
    <WishlistButton dishId={r.dishId} workspace={workspace} />
  </div>;
}
