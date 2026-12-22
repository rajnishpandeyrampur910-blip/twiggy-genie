"use client";

import { useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { api } from "@/lib/client-api";
import type { MealPlan } from "@/lib/group-cart-types";

export function MealPlanCard({ plan, workspace }: { plan: MealPlan; workspace: Workspace }) {
  const [state, setState] = useState<"ready" | "adding" | "added">("ready");
  async function addPlan() {
    setState("adding");
    try {
      await api("/api/cart/combo", "POST", {
        items: plan.items.map(({ dishId, quantity }) => ({ dishId, quantity })), maxTotal: plan.budget,
      });
      await workspace.refreshCart();
      workspace.notify("Meal plan added to your cart.");
      setState("added");
    } catch (error) {
      workspace.notify(error instanceof Error ? error.message : "Could not add the plan.");
      setState("ready");
    }
  }
  return <section className="meal-plan-card" aria-label={plan.kind === "group" ? "Group order and bill split" : "Usual order"}>
    <strong>{plan.kind === "group" ? "Group Order & Bill Split" : "Your usual"}</strong>
    <p>{plan.restaurantName} · {plan.people} {plan.people === 1 ? "person" : "people"}</p>
    {plan.items.map((item) => <div className="preview-line" key={item.dishId}>
      <span>{item.quantity} × {item.name}</span><strong>₹{item.subtotal}</strong>
    </div>)}
    <div className="preview-total"><strong>Total ₹{plan.total}</strong>
      {plan.kind === "group" && <span>₹{plan.perPerson.toFixed(2)} / person</span>}</div>
    <button className="button button-primary full" disabled={state !== "ready" || workspace.busy} onClick={() => void addPlan()}>
      {state === "added" ? "Added to cart" : state === "adding" ? "Adding…" :
        plan.kind === "group" ? "Add Full Combo to Cart" : "Add usual to cart"}
    </button>
  </section>;
}
