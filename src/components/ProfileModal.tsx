"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import type { Diet } from "@/lib/ui-types";
import { api } from "@/lib/client-api";
import { Modal } from "./Modal";
import { Icon } from "./Icon";

const cities = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];
const diets: Diet[] = ["veg", "jain", "eggetarian", "nonveg"];
type ProfileTab = "profile" | "addresses" | "mcp";

export function ProfileModal({ workspace, initialTab, onClose }: {
  workspace: Workspace; initialTab: ProfileTab; onClose: () => void;
}) {
  const user = workspace.user!;
  const [tab, setTab] = useState(initialTab);
  const [city, setCity] = useState(user.city);
  const [address, setAddress] = useState(user.address);
  const [diet, setDiet] = useState<Diet>(user.diet);
  const [allergens, setAllergens] = useState(user.allergens);
  const [tag, setTag] = useState("");
  const [budget, setBudget] = useState(String(user.defaultBudget));
  const [token, setToken] = useState("");
  const [tokenError, setTokenError] = useState("");
  const [copied, setCopied] = useState("");
  const endpoint = typeof window === "undefined" ? "/mcp" : `${window.location.origin}/mcp`;
  useEffect(() => {
    if (tab !== "mcp" || token) return;
    let active = true;
    api<{ token: string }>("/api/auth/mcp").then((r) => { if (active) setToken(r.token); })
      .catch(() => { if (active) setTokenError("Could not load your MCP token."); });
    return () => { active = false; };
  }, [tab, token]);
  function addTag() {
    const value = tag.trim().toLowerCase();
    if (value && !allergens.includes(value)) setAllergens([...allergens, value]);
    setTag("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    const tags = tag.trim() && !allergens.includes(tag.trim().toLowerCase()) ? [...allergens, tag.trim().toLowerCase()] : allergens;
    const result = await workspace.updateProfile({
      ...(city !== user.city ? { city } : {}), address, diet, allergens: tags, defaultBudget: Number(budget),
    });
    if (result) onClose();
  }
  async function saveAddress(e: FormEvent) {
    e.preventDefault();
    const result = await workspace.updateProfile({ address, ...(city !== user.city ? { city } : {}) });
    if (result) onClose();
  }
  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setCopied(label); }
    catch { workspace.notify("Clipboard access is unavailable in this browser."); }
  }
  return <Modal title="Account settings" subtitle="Manage your preferences and MCP connection." onClose={onClose}>
    <div className="segmented">
      <button className={tab === "profile" ? "active" : ""} onClick={() => setTab("profile")}>Preferences</button>
      <button className={tab === "addresses" ? "active" : ""} onClick={() => setTab("addresses")}>Saved Addresses</button>
      <button className={tab === "mcp" ? "active" : ""} onClick={() => setTab("mcp")}>MCP connection</button>
    </div>
    {tab === "profile" ? <form className="form-stack" onSubmit={save}>
      <div className="form-grid">
        <label>City<select value={city} onChange={(e) => setCity(e.target.value)}>
          {[...new Set([...cities, user.city])].map((c) => <option key={c}>{c}</option>)}
        </select></label>
        <label>Diet<select value={diet} onChange={(e) => setDiet(e.target.value as Diet)}>
          {diets.map((d) => <option key={d} value={d}>{d}</option>)}
        </select></label>
      </div>
      <label>Delivery address<input required value={address} onChange={(e) => setAddress(e.target.value)} maxLength={500} /></label>
      <label>Allergens to avoid</label>
      <div className="tag-list">{allergens.map((a) => <span className="tag" key={a}>{a}
        <button type="button" aria-label={`Remove ${a}`} onClick={() => setAllergens(allergens.filter((v) => v !== a))}><Icon name="close" /></button>
      </span>)}</div>
      <div className="inline-field"><input value={tag} onChange={(e) => setTag(e.target.value)} maxLength={80}
        placeholder="e.g. peanut" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }} />
        <button className="button button-quiet" type="button" onClick={addTag}>Add tag</button></div>
      <label>Default budget (₹)<input type="number" min={1} max={1000000} required value={budget} onChange={(e) => setBudget(e.target.value)} /></label>
      <button className="button button-primary full" disabled={workspace.busy}>Save preferences</button>
    </form> : tab === "addresses" ? <form className="form-stack" onSubmit={saveAddress}>
      <p className="muted">Your account’s saved delivery address.</p>
      <label>City<select value={city} onChange={(e) => setCity(e.target.value)}>
        {[...new Set([...cities, user.city])].map((c) => <option key={c}>{c}</option>)}
      </select></label>
      <label>Delivery address<input required value={address} onChange={(e) => setAddress(e.target.value)}
        maxLength={500} autoComplete="street-address" /></label>
      <button className="button button-primary full" disabled={workspace.busy}>Save address</button>
    </form> : <div className="form-stack">
      <p className="muted">Connect Claude Desktop, Cursor, or MCP Inspector using Streamable HTTP and a bearer token.</p>
      {[{ label: "Endpoint URL", value: endpoint }, { label: "Authorization header", value: token ? `Bearer ${token}` : "" }].map((field) =>
        <div className="copy-field" key={field.label}>
          <span>{field.label}</span><div><code>{field.label === "Authorization header" ? (token ? "Bearer ••••••••••••••••" : tokenError || "Loading…") : field.value}</code>
            <button className="icon-button" disabled={!field.value} onClick={() => void copy(field.value, field.label)} aria-label={`Copy ${field.label}`}>
              <Icon name={copied === field.label ? "check" : "copy"} /></button></div>
        </div>)}
      <p className="small-note"><Icon name="shield" /> Keep your bearer token private.</p>
    </div>}
  </Modal>;
}
