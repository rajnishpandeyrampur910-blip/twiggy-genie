"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";
import type { OrderView } from "@/lib/ui-types";
import type { Workspace } from "@/hooks/useWorkspace";
import { OrderSupportActions } from "./OrderSupportActions";
import { OrderProgress } from "./OrderProgress";
import { OrderStatusPill } from "./OrderStatusPill";

export function ChatOrderStatus({ initial, workspace }: { initial: OrderView; workspace: Workspace }) {
  const [order, setOrder] = useState(initial);
  const [error, setError] = useState("");
  useEffect(() => {
    if (order.status === "DELIVERED" || order.status === "CANCELLED") return;
    let active = true;
    const controller = new AbortController();
    const timer = window.setInterval(() => {
      api<OrderView>(`/api/orders/${encodeURIComponent(order.orderId)}/track`, "GET", undefined, controller.signal)
        .then((next) => { if (active) { setOrder(next); setError(""); } })
        .catch(() => { if (active) setError("Could not refresh order status."); });
    }, 4000);
    return () => { active = false; window.clearInterval(timer); controller.abort(); };
  }, [order.orderId, order.status]);
  return <section className="chat-order-status">
    <div className="track-heading"><strong>Order #{order.orderId.slice(-8)} · ₹{order.totalAmount}</strong>
      <OrderStatusPill status={order.status} /></div>
    <OrderProgress order={order} />
    {error && <p role="status">{error}</p>}
    <OrderSupportActions order={order} workspace={workspace} onCancelled={setOrder} />
  </section>;
}
