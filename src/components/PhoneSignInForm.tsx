"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/client-api";
import type { PublicUser } from "@/lib/ui-types";

export function PhoneSignInForm({ link = false, onVerified }: { link?: boolean; onVerified: (user: PublicUser) => void }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState("");
  const [demoCode, setDemoCode] = useState<string>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      if (!challenge) {
        const result = await api<{ challenge: string; demoCode?: string }>("/api/auth/phone/send", "POST", { phone, link });
        setChallenge(result.challenge); setDemoCode(result.demoCode);
      } else {
        const result = await api<{ user: PublicUser }>("/api/auth/phone/verify", "POST", { challenge, code, link });
        onVerified(result.user);
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not verify your number."); }
    finally { setBusy(false); }
  }
  return <form className="form-stack" onSubmit={submit}>
    {!challenge ? <label>Mobile number
      <div className="phone-field"><span>+91</span><input type="tel" inputMode="numeric" autoComplete="tel-national" required
        pattern="[6-9][0-9]{9}" maxLength={10} value={phone} placeholder="10-digit mobile number"
        onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} /></div>
    </label> : <>
      <p className="muted">Enter the verification code for +91 {phone}.</p>
      <label>Verification code<input inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{4,10}"
        maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
      {demoCode && <p className="small-note">Demo verification code · {demoCode}</p>}
    </>}
    <button className="button button-primary full" disabled={busy}>{busy ? "Please wait…" : challenge ? "Verify OTP" : "Send OTP"}</button>
    {challenge && <button type="button" className="text-action" onClick={() => { setChallenge(""); setCode(""); setError(""); }}>Change number or request a new code</button>}
    {error && <p className="inline-error" role="alert">{error}</p>}
  </form>;
}
