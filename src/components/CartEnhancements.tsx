"use client";

import { useEffect, useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { api } from "@/lib/client-api";
import type { SavingsNudge } from "@/lib/cart-insights";

export function CartEnhancements({ workspace }: { workspace: Workspace }) {
  const [link, setLink] = useState("");
  const [sharing, setSharing] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [result, setResult] = useState<{ key: string; nudge: SavingsNudge | null } | null>(null);
  const key = JSON.stringify([workspace.user?.id, workspace.user?.diet, workspace.user?.allergens,
    workspace.user?.defaultBudget, workspace.cart.items]);
  const nudge = result?.key === key ? result.nudge : null;
  useEffect(() => {
    if (!workspace.user || !workspace.cart.items.length) return;
    const controller = new AbortController();
    api<{ nudge: SavingsNudge | null }>("/api/cart/nudge", "GET", undefined, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult({ key, nudge: data.nudge }); }).catch(() => {});
    return () => controller.abort();
  }, [key, workspace.user, workspace.cart.items.length]);
  async function share() {
    setSharing(true);
    try {
      const { token } = await api<{ token: string }>("/api/group-carts", "POST");
      const url = new URL(window.location.pathname, window.location.origin);
      url.searchParams.set("groupCart", token);
      setLink(url.toString());
      try { await navigator.clipboard.writeText(url.toString()); workspace.notify("Group cart link copied."); }
      catch { workspace.notify("Group cart link created. Copy it below."); }
    } catch (e) { workspace.notify(e instanceof Error ? e.message : "Could not share cart."); }
    finally { setSharing(false); }
  }
  async function swap() {
    if (!nudge) return;
    setSwapping(true);
    try {
      await api("/api/cart/swap", "POST", { fromId: nudge.fromId, toId: nudge.toId });
      await workspace.refreshCart();
      workspace.notify("Lower-cost swap applied.");
    } catch (e) { workspace.notify(e instanceof Error ? e.message : "Could not apply swap."); }
    finally { setSwapping(false); }
  }
  return <>
    {nudge && <div className="savings-nudge">
      <strong>Genie Savings Nudge</strong>
      <p>Swap {nudge.fromName} for {nudge.toName} and save ₹{nudge.savings}.</p>
      <button className="text-action" disabled={swapping || workspace.busy} onClick={() => void swap()}>Apply swap</button>
    </div>}
    <div className="share-group">
      <button className="button button-quiet full" disabled={sharing || workspace.busy} onClick={() => void share()}>
        {sharing ? "Creating link…" : "Share Group Cart Link"}
      </button>
      {link && <><input aria-label="Group cart link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        <a className="text-action" href={link}>Open shared cart</a></>}
    </div>
  </>;
}
