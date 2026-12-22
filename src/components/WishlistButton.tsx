"use client";

import { useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { api } from "@/lib/client-api";
import { Icon } from "./Icon";

export function WishlistButton({ dishId, workspace, onAuth }: { dishId: string; workspace: Workspace; onAuth: () => void }) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!workspace.user) { onAuth(); return; }
    setBusy(true);
    try {
      await api("/api/profile/wishlist", "POST", { dishId });
      setSaved(true); workspace.notify("Saved to your wishlist.");
    } catch (e) { workspace.notify(e instanceof Error ? e.message : "Could not save dish."); }
    finally { setBusy(false); }
  }
  return <button className="text-action" type="button" disabled={busy || saved} onClick={() => void save()}>
    <Icon name="star" /> {saved ? "Saved" : "Save to wishlist"}</button>;
}
