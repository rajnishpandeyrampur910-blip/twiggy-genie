"use client";

import { useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import type { Recommendation } from "@/lib/ui-types";
import { Icon } from "./Icon";

export function RecommendationComboFooter({ recommendations, workspace, streaming }: {
  recommendations: Recommendation[]; workspace: Workspace; streaming: boolean;
}) {
  const [state, setState] = useState<"ready" | "adding" | "added">("ready");
  const dishes = [...new Map(recommendations.map((dish) => [dish.dishId, dish])).values()];
  if (dishes.length < 2) return null;
  const total = dishes.reduce((sum, dish) => sum + dish.price, 0);
  const restaurantIds = new Set(dishes.map((dish) => dish.restaurantId));
  const restaurantId = dishes[0].restaurantId;
  const issue = dishes.length > 12 ? "A combo can contain up to 12 dishes." :
    restaurantIds.size > 1 ? "These dishes are from different restaurants. Add dishes from one restaurant at a time." :
    dishes.some((dish) => !dish.canAdd) ? "Some dishes are outside your city." :
    workspace.cart.restaurantId && workspace.cart.restaurantId !== restaurantId ? "Clear your cart to order from this restaurant." :
    workspace.user && workspace.cart.subtotal + total > workspace.user.defaultBudget ? "This would exceed your budget." : "";

  async function addAll() {
    setState("adding");
    const added = await workspace.addCombo(dishes.map(({ dishId }) => ({ dishId, quantity: 1 })));
    setState(added ? "added" : "ready");
  }

  return <div className="recommendation-combo">
    <div className="combo-summary"><span>{dishes.length} dishes</span><strong>₹{total.toLocaleString("en-IN")}</strong></div>
    <button className={`button ${state === "added" ? "button-quiet" : "button-primary"}`} disabled={streaming || workspace.busy || state !== "ready" || !!issue}
      onClick={() => void addAll()}>
      {state === "added" ? <><Icon name="check" /> Added</> : state === "adding" ? "Adding…" : "Add all to cart"}
    </button>
    {issue && state !== "added" && <p className="combo-note">{issue}</p>}
    {state === "added" && <span className="sr-only" role="status">All dishes added to cart.</span>}
  </div>;
}
