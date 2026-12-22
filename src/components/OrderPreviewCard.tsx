"use client";

import { useState } from "react";
import type { OrderView, Preview } from "@/lib/ui-types";
import { Icon } from "./Icon";

export function OrderPreviewCard({ preview, onPlace, onCancel }: {
  preview: Preview; onPlace: (id: string, high: boolean) => Promise<OrderView | null>;
  onCancel?: () => void;
}) {
  const [state, setState] = useState<"open" | "placed" | "cancelled">("open");
  const [extra, setExtra] = useState(false);
  const [busy, setBusy] = useState(false);
  if (state !== "open") return <div className="preview-closed"><Icon name={state === "placed" ? "check" : "close"} />
    {state === "placed" ? "Order placed" : "Preview dismissed"}</div>;
  return <div className="preview-card">
    <div className="preview-title"><Icon name="receipt" /><strong>Order preview</strong></div>
    {preview.items.map((item) => <div className="preview-line" key={item.dishId}>
      <span>{item.quantity} × {item.name}</span><strong>₹{item.subtotal}</strong>
    </div>)}
    <div className="preview-total"><strong>Total</strong><strong>₹{preview.totalAmount}</strong></div>
    <p className="small-note"><Icon name="clock" /> Estimated delivery in {preview.deliveryEtaMinutes} min</p>
    {preview.requiresExtraConfirmation && <label className="confirm-extra"><input type="checkbox" checked={extra}
      onChange={(e) => setExtra(e.target.checked)} /> I explicitly confirm this order above ₹2,000.</label>}
    <div className="preview-actions">
      <button className="button button-primary" disabled={busy || (preview.requiresExtraConfirmation && !extra)} onClick={async () => {
        setBusy(true);
        try { if (await onPlace(preview.confirmationId, extra)) setState("placed"); }
        finally { setBusy(false); }
      }}>Confirm &amp; Place Order</button>
      <button className="button button-quiet" onClick={() => { setState("cancelled"); onCancel?.(); }}>Cancel</button>
    </div>
  </div>;
}
