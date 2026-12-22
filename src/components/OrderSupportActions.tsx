"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { api } from "@/lib/client-api";
import type { CancellationQuote } from "@/lib/chat-protocol";
import type { OrderView } from "@/lib/ui-types";
import { issueReasons, type Refund } from "@/lib/profile-types";
import { rupees } from "@/lib/refund-policy";
import { Modal } from "./Modal";
import { RefundPolicy } from "./RefundPolicy";
import { ProfileSupport } from "./ProfileSupport";

export function CancelOrderDialog({ orderId, workspace, onClose, onCancelled }: {
  orderId: string; workspace: Workspace; onClose: () => void; onCancelled?: (order: OrderView) => void;
}) {
  const [quote, setQuote] = useState<CancellationQuote>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function load() {
    try { setQuote(await api<CancellationQuote>(`/api/orders/${encodeURIComponent(orderId)}/cancellation`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load cancellation details."); }
  }
  useEffect(() => {
    let active = true;
    api<CancellationQuote>(`/api/orders/${encodeURIComponent(orderId)}/cancellation`)
      .then((q) => { if (active) setQuote(q); })
      .catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "Could not load cancellation details."); });
    return () => { active = false; };
  }, [orderId]);
  async function confirm() {
    if (!quote?.allowed || saving) return;
    setSaving(true); setError("");
    const order = await workspace.cancel(orderId, quote.refundPaise);
    if (order) { onCancelled?.(order); onClose(); }
    else { setError("Cancellation could not be completed. Review the latest refund details."); await load(); }
    setSaving(false);
  }
  return <Modal title="Cancel order" subtitle={`Order #${orderId.slice(-8)}`} onClose={onClose}>
    {quote && <div className="refund-quote" aria-live="polite">
      <strong>{quote.note}</strong>
      {quote.allowed && <><span>Refund to Genie Cash · {rupees(quote.refundPaise)}</span>
        <span>Preparation fee · {rupees(quote.feePaise)}</span></>}
    </div>}
    {error && <p className="inline-error" role="alert">{error}</p>}
    <RefundPolicy />
    <div className="dialog-actions">
      <button className="button button-quiet" onClick={onClose}>Keep order</button>
      <button className="button button-danger" disabled={!quote?.allowed || saving} onClick={() => void confirm()}>
        {saving ? "Cancelling…" : "Confirm cancellation"}</button>
    </div>
  </Modal>;
}

function ReportIssueDialog({ order, workspace, onClose }: { order: OrderView; workspace: Workspace; onClose: () => void }) {
  const [reason, setReason] = useState<(typeof issueReasons)[number]>(issueReasons[0]);
  const [dishId, setDishId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError("");
    try {
      const refund = await api<Refund>(`/api/orders/${encodeURIComponent(order.orderId)}/issues`, "POST",
        { reason, ...(dishId ? { dishId } : {}) });
      workspace.notify(`Refund of ${rupees(refund.amountPaise)} credited to Genie Cash.`); onClose();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit your issue."); }
    finally { setSaving(false); }
  }
  return <Modal title="Report an order issue" subtitle="A valid report credits a full refund for the selected items to Genie Cash." onClose={onClose}>
    <form className="form-stack" onSubmit={submit}>
      <label>Issue type<select value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
        {issueReasons.map((r) => <option key={r}>{r}</option>)}
      </select></label>
      <label>Affected items<select value={dishId} onChange={(e) => setDishId(e.target.value)}>
        <option value="">Entire order · ₹{order.totalAmount}</option>
        {order.items.map((item) => <option value={item.dishId} key={item.dishId}>All {item.name} · ₹{item.subtotal}</option>)}
      </select></label>
      {error && <p className="inline-error" role="alert">{error}</p>}
      <button className="button button-primary full" disabled={saving}>{saving ? "Submitting…" : "Submit refund request"}</button>
    </form>
  </Modal>;
}

export function OrderSupportActions({ order, workspace, onCancelled }: {
  order: OrderView; workspace: Workspace; onCancelled?: (order: OrderView) => void;
}) {
  const [dialog, setDialog] = useState<"cancel" | "issue" | "support" | null>(null);
  if (order.status === "CANCELLED") return null;
  return <div className="order-support-actions">
    {order.status === "OUT_FOR_DELIVERY" ? <><p>Order is out for delivery — use Help &amp; Support for missing or damaged items.</p>
      <button className="text-action" onClick={() => setDialog("support")}>Help &amp; Support</button></> :
      order.status === "DELIVERED" ? <button className="text-action" onClick={() => setDialog("issue")}>Report an issue</button> :
        <button className="text-action" disabled={workspace.busy} onClick={() => setDialog("cancel")}>Cancel order</button>}
    {dialog === "cancel" && <CancelOrderDialog orderId={order.orderId} workspace={workspace}
      onClose={() => setDialog(null)} onCancelled={onCancelled} />}
    {dialog === "issue" && <ReportIssueDialog order={order} workspace={workspace} onClose={() => setDialog(null)} />}
    {dialog === "support" && <Modal title="Help & Support" onClose={() => setDialog(null)}>
      <ProfileSupport workspace={workspace} initialOrderId={order.orderId} />
    </Modal>}
  </div>;
}

export function CancellationCard({ quote, workspace }: { quote: CancellationQuote; workspace: Workspace }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return <div className="refund-quote">
    <strong>Order #{quote.orderId.slice(-8)}</strong><span>{done ? "Cancelled" : quote.note}</span>
    {quote.allowed && !done && <button className="button button-quiet" onClick={() => setOpen(true)}>Review cancellation</button>}
    {open && <CancelOrderDialog orderId={quote.orderId} workspace={workspace} onClose={() => setOpen(false)} onCancelled={() => setDone(true)} />}
  </div>;
}
