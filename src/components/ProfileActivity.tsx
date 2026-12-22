"use client";

import type { Workspace } from "@/hooks/useWorkspace";
import { useProfileResource } from "@/hooks/useProfileResource";
import { api } from "@/lib/client-api";
import { rupees } from "@/lib/refund-policy";
import type { RefundList, WishlistDish } from "@/lib/profile-types";
import { OrderSupportActions } from "./OrderSupportActions";

export function ProfileOrders({ workspace }: { workspace: Workspace }) {
  return <section className="profile-section"><h3>Your Orders</h3>
    {!workspace.orders.length && <p className="muted">No orders yet.</p>}
    {workspace.orders.map((order) => <article className="profile-list-card" key={order.orderId}>
      <strong>Order #{order.orderId.slice(-8)} · ₹{order.totalAmount}</strong>
      <p>{order.status.replaceAll("_", " ")} · {new Date(order.createdAt).toLocaleString("en-IN")}</p>
      <p>{order.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
      <OrderSupportActions order={order} workspace={workspace} />
    </article>)}
  </section>;
}
export function ProfileRefunds() {
  const { data, error } = useProfileResource<RefundList>("/api/profile/refunds");
  return <section className="profile-section"><h3>Your Refunds</h3>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {!data && !error && <p className="muted">Loading refunds…</p>}
    {data && !data.refunds.length && <p className="muted">No refunds have been credited yet.</p>}
    {data?.refunds.map((r) => <article className="profile-list-card" key={r.id}>
      <strong>Order #{r.orderId} · {rupees(r.amountPaise)}</strong>
      <p>{r.dishSummary}</p><p>{r.reason} · Fee {rupees(r.feePaise)}</p>
      <p>Refunded to Genie Cash · {new Date(r.createdAt).toLocaleString("en-IN")}</p>
    </article>)}
  </section>;
}
export function ProfileWishlist({ workspace }: { workspace: Workspace }) {
  const { data, error, reload } = useProfileResource<{ items: WishlistDish[] }>("/api/profile/wishlist");
  async function remove(dishId: string) {
    try { await api("/api/profile/wishlist", "DELETE", { dishId }); reload(); }
    catch (e) { workspace.notify(e instanceof Error ? e.message : "Could not remove dish."); }
  }
  return <section className="profile-section"><h3>Your Wishlist</h3>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {data && !data.items.length && <p className="muted">Save dishes from the catalog or Genie’s recommendations.</p>}
    {data?.items.map((d) => <article className="profile-list-card" key={d.dishId}>
      <strong>{d.name} · ₹{d.price}</strong><p>{d.restaurantName}</p>
      <div className="profile-inline-actions">
        <button className="text-action" disabled={!d.compatible || workspace.busy} onClick={() => void workspace.addDish(d.dishId)}>Add to cart</button>
        <button className="text-action" onClick={() => void remove(d.dishId)}>Remove</button>
      </div>
    </article>)}
  </section>;
}
