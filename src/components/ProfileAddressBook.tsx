"use client";

import { useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { useProfileResource } from "@/hooks/useProfileResource";
import { api } from "@/lib/client-api";
import type { PublicUser } from "@/lib/ui-types";
import type { SavedAddress } from "@/lib/profile-types";
import { AddressFields, type AddressFieldsValue } from "./AddressFields";

export function ProfileAddressBook({ workspace }: { workspace: Workspace }) {
  const { data, error, reload } = useProfileResource<{ addresses: SavedAddress[] }>("/api/profile/addresses");
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  async function save(value: AddressFieldsValue, id?: string) {
    setBusy(true); setFailure("");
    try {
      const result = await api<{ user: PublicUser }>("/api/profile/addresses", id ? "PATCH" : "POST", { ...value, ...(id ? { id } : {}) });
      workspace.acceptSession(result.user); setEditing(null); reload();
    } catch (e) { setFailure(e instanceof Error ? e.message : "Could not save address."); }
    finally { setBusy(false); }
  }
  async function change(address: SavedAddress, remove: boolean) {
    setBusy(true); setFailure("");
    try {
      const result = await api<{ user?: PublicUser }>("/api/profile/addresses", remove ? "DELETE" : "PATCH",
        remove ? { id: address.id } : { id: address.id, street: address.street, area: address.area, city: address.city, isDefault: true });
      if (result.user) workspace.acceptSession(result.user);
      reload();
    } catch (e) { setFailure(e instanceof Error ? e.message : "Could not update address."); }
    finally { setBusy(false); }
  }
  return <section className="profile-section">
    <h3>Saved Addresses</h3>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {editing ? <>
      <AddressFields key={editing === "new" ? "new" : editing.id} initialCity={editing === "new" ? workspace.user!.city : editing.city}
        initial={editing === "new" ? undefined : editing} saving={busy}
        onSave={(value) => void save(value, editing === "new" ? undefined : editing.id)} />
      <button className="text-action" onClick={() => setEditing(null)}>Back to addresses</button>
    </> : <>
      {!data && !error && <p className="muted">Loading addresses…</p>}
      {data?.addresses.map((a) => <article className="profile-list-card" key={a.id}>
        <strong>{a.street}{a.isDefault && <span className="demo-badge"> Default</span>}</strong>
        <p>{[a.area, a.city].filter(Boolean).join(", ")}</p>
        <div className="profile-inline-actions">
          <button className="text-action" disabled={busy} onClick={() => setEditing(a)}>Edit</button>
          {!a.isDefault && <><button className="text-action" disabled={busy} onClick={() => void change(a, false)}>Set default</button>
            <button className="text-action" disabled={busy} onClick={() => void change(a, true)}>Remove</button></>}
        </div>
      </article>)}
      <button className="button button-primary full" onClick={() => setEditing("new")}>Add address</button>
    </>}
    {failure && <p className="inline-error" role="alert">{failure}</p>}
  </section>;
}
