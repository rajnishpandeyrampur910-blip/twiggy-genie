"use client";

import { useState, type FormEvent } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import type { Diet } from "@/lib/ui-types";
import { api } from "@/lib/client-api";
import { PhoneSignInForm } from "./PhoneSignInForm";

export function ProfileAccountForm({ workspace }: { workspace: Workspace }) {
  const user = workspace.user!;
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [diet, setDiet] = useState<Diet>(user.diet);
  const [allergens, setAllergens] = useState(user.allergens.join(", "));
  const [budget, setBudget] = useState(String(user.defaultBudget));
  const [linkPhone, setLinkPhone] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault(); setError(""); setSaved(false);
    const tags = [...new Set(allergens.split(",").map((a) => a.trim().toLowerCase()).filter(Boolean))];
    if (tags.length > 50 || tags.some((a) => a.length > 80)) { setError("Check your allergen list."); return; }
    const result = await workspace.updateProfile({ name, ...(email.trim() ? { email } : {}), diet, allergens: tags, defaultBudget: Number(budget) });
    if (result) setSaved(true);
    else setError("Your profile could not be saved. Check your details and try again.");
  }
  async function linkGoogle() {
    try { const { url } = await api<{ url: string }>("/api/auth/google", "POST"); window.location.assign(url); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not connect Google."); }
  }
  return <section className="profile-section">
    <h3>Edit Profile</h3>
    <form className="form-stack" onSubmit={save}>
      <label>Full name<input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>Email<input type="email" maxLength={254} value={email} placeholder="Add an email" onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Diet<select value={diet} onChange={(e) => setDiet(e.target.value as Diet)}>
        {["veg", "jain", "eggetarian", "nonveg"].map((d) => <option key={d} value={d}>{d}</option>)}
      </select></label>
      <label>Allergens to avoid<input value={allergens} onChange={(e) => setAllergens(e.target.value)} placeholder="Peanuts, milk" /></label>
      <label>Default budget (₹)<input type="number" min={1} max={1000000} required value={budget} onChange={(e) => setBudget(e.target.value)} /></label>
      <button className="button button-primary full" disabled={workspace.busy}>Save profile</button>
    </form>
    {saved && <p role="status" className="muted">Profile saved.</p>}
    <div className="profile-list-card">
      <strong>Phone number</strong><p>{user.phone ? `+91 ${user.phone}` : "No verified phone linked"}</p>
      <button className="text-action" onClick={() => setLinkPhone(!linkPhone)}>{linkPhone ? "Close" : user.phone ? "Change phone" : "Link phone"}</button>
      {linkPhone && <PhoneSignInForm link onVerified={(next) => { workspace.acceptSession(next); setLinkPhone(false); }} />}
    </div>
    <button className="button button-quiet full" onClick={() => void linkGoogle()}>Link Google account</button>
    {error && <p role="alert" className="inline-error">{error}</p>}
  </section>;
}
