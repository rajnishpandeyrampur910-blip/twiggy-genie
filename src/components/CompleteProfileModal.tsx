"use client";

import { useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { api } from "@/lib/client-api";
import type { PublicUser } from "@/lib/ui-types";
import { Modal } from "./Modal";
import { AddressFields, type AddressFieldsValue } from "./AddressFields";

export function CompleteProfileModal({ workspace }: { workspace: Workspace }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function save(address: AddressFieldsValue, name: string) {
    setSaving(true); setError("");
    try {
      const result = await api<{ user: PublicUser }>("/api/profile/setup", "POST", { ...address, name });
      workspace.acceptSession(result.user);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save your profile."); }
    finally { setSaving(false); }
  }
  return <Modal title="Finish your profile" subtitle="Add your name and delivery address to get started."
    onClose={() => void workspace.logout()}>
    <AddressFields initialCity={workspace.user?.city ?? "Bengaluru"} includeName saving={saving} onSave={(a, n) => void save(a, n)} />
    {error && <p role="alert" className="inline-error">{error}</p>}
    <button className="text-action" type="button" onClick={() => void workspace.logout()}>Sign out</button>
  </Modal>;
}
