"use client";

import { useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import type { CatalogRestaurant, Preview } from "@/lib/ui-types";
import { api } from "@/lib/client-api";
import { Icon } from "./Icon";
import { OrderPreviewCard } from "./OrderPreviewCard";
import { CartEnhancements } from "./CartEnhancements";
import { OrderSupportActions } from "./OrderSupportActions";

const stages = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"] as const;
const labels = ["Placed", "Accepted", "Preparing", "On the way", "Delivered"];

export function CartAndOrdersDrawer({ workspace, restaurants, onAuth }: {
  workspace: Workspace; restaurants: CatalogRestaurant[]; onAuth: () => void;
}) {
  const [previewState, setPreview] = useState<{ preview: Preview; cart: Workspace["cart"] } | null>(null);
  const [loading, setLoading] = useState(false);
  const { cart, user, orders } = workspace;
  const preview = previewState?.cart === cart ? previewState.preview : null;
  const restaurant = restaurants.find((r) => r.id === cart.restaurantId);
  async function requestPreview() {
    setLoading(true);
    try { setPreview({ preview: await api<Preview>("/api/orders/preview", "POST"), cart }); }
    catch (e) { workspace.notify(e instanceof Error ? e.message : "Could not preview order."); }
    finally { setLoading(false); }
  }
  return <aside className="panel drawer-panel" aria-label="Cart and orders">
    <div className="panel-heading">
      <span className="heading-icon gold"><Icon name="bag" /></span>
      <div><h2>Cart &amp; Orders</h2><p>Your order activity</p></div>
    </div>
    <div className="drawer-scroll">
    <div className="drawer-section" id="active-cart" tabIndex={-1}>
      <div className="section-title"><h3>Active cart</h3><span className="count-badge">{cart.items.reduce((n, i) => n + i.quantity, 0)}</span></div>
      {!cart.items.length ? <div className="empty-cart">
        <span className="empty-illustration"><Icon name="bag" /></span>
        <strong>Your cart is empty</strong>
        <p>Add a dish from the catalog or ask Genie for suggestions.</p>
        <button className="text-action" onClick={() => user ? document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" }) : onAuth()}>
          {user ? "Explore catalog" : "Sign in to start"} <Icon name="chevron" /></button>
      </div> : <>
        <div className="cart-restaurant"><Icon name="bowl" />{restaurant?.name ?? cart.restaurantId}</div>
        <div className="cart-items">{cart.items.map((item) => <div className="cart-item" key={item.dishId}>
          <strong>{item.name}</strong><small>₹{item.subtotal}</small>
          <div className="quantity-control">
            <button disabled={workspace.busy} onClick={() => void workspace.setQuantity(item.dishId, item.quantity - 1)} aria-label={`Remove one ${item.name}`}><Icon name="minus" /></button>
            <span>{item.quantity}</span>
            <button disabled={workspace.busy || item.quantity >= 99} onClick={() => void workspace.setQuantity(item.dishId, item.quantity + 1)} aria-label={`Add one ${item.name}`}><Icon name="plus" /></button>
          </div>
        </div>)}</div>
        <div className="cart-total"><span>Subtotal</span><strong>₹{cart.subtotal}</strong></div>
        <CartEnhancements key={user?.id} workspace={workspace} />
        {user && cart.subtotal > user.defaultBudget && <p className="inline-error">Over your ₹{user.defaultBudget} budget.</p>}
        {preview ? <OrderPreviewCard preview={preview} onPlace={workspace.place} onCancel={() => setPreview(null)} /> : <div className="cart-actions">
          <button className="button button-primary full" disabled={loading || workspace.busy || !!user && cart.subtotal > user.defaultBudget}
            onClick={() => void requestPreview()}>{loading ? "Preparing…" : "Preview order"}</button>
          <button className="text-action" disabled={workspace.busy} onClick={() => void workspace.clearCart()}><Icon name="trash" /> Clear cart</button>
        </div>}
      </>}
    </div>
    <div className="drawer-section orders-section" id="your-orders" tabIndex={-1}>
      <div className="section-title"><h3>Live order tracker</h3><Icon name="clock" /></div>
      {!orders.length ? <div className="empty-orders"><Icon name="receipt" /><div><strong>No orders yet</strong>
        <p>Order updates will appear here in real time.</p></div></div> : orders.map((order) => {
        const index = stages.findIndex((s) => s === order.status);
        return <div className="order-track" key={order.orderId}>
          <div className="track-heading"><strong>₹{order.totalAmount}</strong><span>{order.status.replaceAll("_", " ")}</span></div>
          <small>#{order.orderId.slice(-8)}</small>
          {order.status !== "CANCELLED" && <ol className="timeline">{stages.map((stage, i) =>
            <li key={stage} className={i <= index ? "complete" : ""}><span />{labels[i]}</li>)}</ol>}
          <OrderSupportActions order={order} workspace={workspace} />
        </div>;
      })}
    </div>
    </div>
  </aside>;
}
