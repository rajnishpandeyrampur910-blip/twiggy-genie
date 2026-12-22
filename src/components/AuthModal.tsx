"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "./Modal";
import { Icon } from "./Icon";
import { GoogleMark } from "./GoogleMark";
import type { Workspace } from "@/hooks/useWorkspace";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo-account";

export function AuthModal({ workspace, demoEnabled, onClose, initialError = "" }: {
  workspace: Workspace; demoEnabled: boolean; onClose: () => void; initialError?: string;
}) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [failed, setFailed] = useState(initialError);

  function switchMode(next: "login" | "signup") {
    setMode(next); setFailed(""); setPassword("");
  }
  async function submit(e: FormEvent) {
    e.preventDefault(); setFailed("");
    if (mode === "signup" && !name.trim()) { setFailed("Enter your full name to create an account."); return; }
    if (await workspace.authenticate(email, password, mode === "signup" ? name.trim() : undefined, address)) onClose();
    else setFailed(mode === "signup" ? "Could not create your account. Check your details and try again." :
      "Could not sign in. Check your email and password and try again.");
  }
  async function signInAsDemo() {
    setFailed("");
    if (await workspace.authenticate(DEMO_EMAIL, DEMO_PASSWORD)) onClose();
    else setFailed("Could not open the demo account.");
  }
  return <Modal title="Sign in to Twiggy Genie" subtitle="Your preferences and orders stay with your account."
    variant="auth" onClose={onClose}>
    <div className="segmented auth-tabs" aria-label="Account access">
      <button type="button" aria-pressed={mode === "login"} className={mode === "login" ? "active" : ""}
        onClick={() => switchMode("login")}>Sign in</button>
      <button type="button" aria-pressed={mode === "signup"} className={mode === "signup" ? "active" : ""}
        onClick={() => switchMode("signup")}>Create Account</button>
    </div>
    <form className="form-stack" onSubmit={submit}>
      {mode === "signup" && <label>Full Name<input required maxLength={100} value={name}
        onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>}
      <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
        autoComplete="email" placeholder="you@example.com" /></label>
      <label>Password<input type="password" required minLength={mode === "signup" ? 8 : 1} maxLength={72}
        value={password} onChange={(e) => setPassword(e.target.value)}
        autoComplete={mode === "signup" ? "new-password" : "current-password"} /></label>
      {mode === "signup" && <label>Delivery Address (optional)
        <input maxLength={500} autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)}
          placeholder="Flat, street or area" /></label>}
      <button className="button button-primary full" disabled={workspace.busy}>
        {mode === "login" ? "Sign in" : "Create Account"}</button>
    </form>
    {failed && <p className="inline-error" role="alert">{failed}</p>}
    <div className="demo-option auth-options">
      <a className="button button-quiet full google-button" href="/api/auth/google"><GoogleMark /> Continue with Google</a>
      {demoEnabled && <button className="button button-quiet full demo-button" type="button" disabled={workspace.busy}
        onClick={() => void signInAsDemo()}><Icon name="sparkle" /> Use Demo Account</button>}
    </div>
  </Modal>;
}
