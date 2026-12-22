"use client";

import { useState, type FormEvent } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { useProfileResource } from "@/hooks/useProfileResource";
import { api } from "@/lib/client-api";

type Ticket = { id: string; category: string; message: string; status: string; createdAt: string };
export function ProfileSupport({ workspace, initialOrderId = "" }: { workspace: Workspace; initialOrderId?: string }) {
  const { data, error, reload } = useProfileResource<{ tickets: Ticket[] }>("/api/support");
  const [category, setCategory] = useState(initialOrderId ? "Missing or damaged items" : "Delivery issue");
  const [orderId, setOrderId] = useState(initialOrderId);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setFailure("");
    try {
      await api("/api/support", "POST", { category, message, ...(orderId ? { orderId } : {}) });
      setMessage(""); reload(); workspace.notify("Support request submitted.");
    } catch (e) { setFailure(e instanceof Error ? e.message : "Could not submit your request."); }
    finally { setBusy(false); }
  }
  return <section className="profile-section"><h3>Help &amp; Support</h3>
    <form className="form-stack" onSubmit={submit}>
      <label>Related order<select value={orderId} onChange={(e) => setOrderId(e.target.value)}>
        <option value="">General support</option>{workspace.orders.map((o) => <option key={o.orderId} value={o.orderId}>#{o.orderId.slice(-8)}</option>)}
      </select></label>
      <label>Category<select value={category} onChange={(e) => setCategory(e.target.value)}>
        {["Delivery issue", "Missing or damaged items", "Account help", "Other"].map((c) => <option key={c}>{c}</option>)}
      </select></label>
      <label>How can we help?<textarea minLength={10} maxLength={2000} required value={message} onChange={(e) => setMessage(e.target.value)} /></label>
      <button className="button button-primary full" disabled={busy}>Submit support request</button>
    </form>
    {(failure || error) && <p className="inline-error" role="alert">{failure || error}</p>}
    {data?.tickets.map((t) => <article className="profile-list-card" key={t.id}>
      <strong>{t.category} · {t.status}</strong><p>{t.message}</p><p>{new Date(t.createdAt).toLocaleString("en-IN")}</p>
    </article>)}
  </section>;
}
