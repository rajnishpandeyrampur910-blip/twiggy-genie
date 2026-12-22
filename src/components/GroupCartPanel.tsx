"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { api } from "@/lib/client-api";
import type { GroupCartView } from "@/lib/group-cart-types";

function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}
const tokenSnapshot = () => new URLSearchParams(window.location.search).get("groupCart") ?? "";
const serverToken = () => "";

export function GroupCartPanel({ workspace }: { workspace: Workspace }) {
  const token = useSyncExternalStore(subscribe, tokenSnapshot, serverToken);
  if (!token) return null;
  return <SharedCart key={token + ":" + (workspace.user?.id ?? "guest")} token={token} workspace={workspace} />;
}

function SharedCart({ token, workspace }: { token: string; workspace: Workspace }) {
  const [view, setView] = useState<GroupCartView | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [dish, setDish] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const load = () => api<GroupCartView>("/api/group-carts/" + encodeURIComponent(token), "GET", undefined, controller.signal)
      .then((next) => { if (active) { setView(next); setError(""); } })
      .catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "Could not load shared cart."); });
    void load();
    const timer = window.setInterval(load, 5000);
    return () => { active = false; controller.abort(); window.clearInterval(timer); };
  }, [token]);
  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const next = await api<GroupCartView>("/api/group-carts/" + encodeURIComponent(token), "POST", {
        dishId: dish, quantity, name: workspace.user?.name ?? name,
      });
      setView(next); setError(""); setQuantity(1);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add the dish."); }
    finally { setBusy(false); }
  }
  async function move() {
    setBusy(true);
    try {
      await api("/api/group-carts/" + encodeURIComponent(token) + "/checkout", "POST");
      await workspace.refreshCart();
      setView((current) => current && { ...current, closed: true });
      workspace.notify("Shared items are ready in your active cart.");
      document.getElementById("active-cart")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not move the shared cart."); }
    finally { setBusy(false); }
  }
  return <section className="shared-cart-panel" aria-label="Shared group cart">
    <div className="section-title"><h2>Shared group cart</h2><a href={window.location.pathname}>Close</a></div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {!view && !error && <p role="status">Loading shared cart…</p>}
    {view && <>
      <p>{view.restaurant.name} · Link expires {new Date(view.expiresAt).toLocaleString()}</p>
      <div className="shared-items">{view.items.map((item, index) => <div className="preview-line" key={item.dishId + ":" + index}>
        <span>{item.quantity} × {item.name} <small>· {item.contributor}</small></span><strong>₹{item.subtotal}</strong>
      </div>)}</div>
      <div className="preview-total"><strong>Total ₹{view.total}</strong></div>
      {view.closed ? <p>This cart has been moved to the host’s checkout.</p> : <>
        <form className="shared-cart-form" onSubmit={add}>
          {!workspace.user && <label>Your name<input required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></label>}
          <label>Dish<select required value={dish} onChange={(e) => setDish(e.target.value)}>
            <option value="">Choose a dish</option>{view.menu.map((item) => <option value={item.id} key={item.id}>{item.name} · ₹{item.price}</option>)}
          </select></label>
          <label>Quantity<input type="number" min={1} max={99} required value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></label>
          <button className="button button-quiet" disabled={busy || !dish}>Add to shared cart</button>
        </form>
        {view.isOwner && <button className="button button-primary" disabled={busy} onClick={() => void move()}>Move to cart for checkout</button>}
      </>}
    </>}
  </section>;
}
