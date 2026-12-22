"use client";

import { useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import type { MealPlan } from "@/lib/group-cart-types";
import { Icon } from "./Icon";

export function MealPlanCard({ plan, workspace }: { plan: MealPlan; workspace: Workspace }) {
  const [state, setState] = useState<"ready" | "adding" | "added">("ready");
  async function addPlan() {
    setState("adding");
    const added = await workspace.addCombo(plan.items.map(({ dishId, quantity }) => ({ dishId, quantity })), plan.budget);
    setState(added ? "added" : "ready");
  }
  return <section className="meal-plan-card" aria-label={plan.kind === "group" ? "Group order and bill split" : "Usual order"}>
    <strong>{plan.kind === "group" ? "Group Order & Bill Split" : "Your usual"}</strong>
    <p>{plan.restaurantName} · {plan.people} {plan.people === 1 ? "person" : "people"}</p>
    {plan.items.map((item) => <div className="preview-line" key={item.dishId}>
      <span>{item.quantity} × {item.name}</span><strong>₹{item.subtotal}</strong>
    </div>)}
    <div className="preview-total"><strong>Total ₹{plan.total}</strong>
      {plan.kind === "group" && <span>₹{plan.perPerson.toFixed(2)} / person</span>}</div>
    <button className={`button ${state === "added" ? "button-quiet" : "button-primary"} full`} disabled={state !== "ready" || workspace.busy} onClick={() => void addPlan()}>
      {state === "added" ? <><Icon name="check" /> Added</> : state === "adding" ? "Adding…" :
        plan.kind === "group" ? "Add all to cart" : "Add usual to cart"}
    </button>
  </section>;
}
