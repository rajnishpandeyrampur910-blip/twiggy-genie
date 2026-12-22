"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PublicUser } from "@/lib/ui-types";
import { accountInitials, isDemoAccount } from "@/lib/demo-account";
import { Icon } from "./Icon";

export function AccountPill({ user, busy, onAddresses, onPreferences, onSwitchAccount }: {
  user: PublicUser; busy: boolean; onAddresses: () => void; onPreferences: () => void; onSwitchAccount: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const demo = isDemoAccount(user.email);
  const profileName = user.name?.trim() || (demo ? "Demo User" : "Your account");
  const displayName = demo ? "Demo User" : profileName;
  const contact = user.email?.trim() || (user.phone ? `+91 ${user.phone}` : "");
  useEffect(() => {
    if (!open) return;
    const pointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener("pointerdown", pointer);
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("pointerdown", pointer);
      document.removeEventListener("keydown", keyboard);
    };
  }, [open]);
  function navigate(action: () => void) { setOpen(false); action(); }
  return <div className="account-switcher" ref={root}>
    <button ref={trigger} className="account-pill" type="button" aria-expanded={open} aria-controls={id}
      aria-label={`Account menu for ${displayName}, ${contact}`} onClick={() => setOpen(!open)}>
      <span className="account-avatar" aria-hidden="true">{accountInitials(displayName, contact)}</span>
      <span className="account-pill-text"><strong>{displayName} {demo && <span className="demo-badge">Demo</span>}</strong>
        <small>{contact}</small></span>
      <Icon name="down" className="account-chevron" />
    </button>
    {open && <div className="account-dropdown" id={id}>
      <div className="account-details">
        <strong>{profileName}</strong>{contact && <span>{contact}</span>}
        <small>{demo ? "Demo Account" : "Personal Account"}</small>
      </div>
      <nav className="account-links" aria-label="Account navigation">
        <a href="#your-orders" onClick={() => setOpen(false)}><Icon name="receipt" /> Your Orders</a>
        <button type="button" onClick={() => navigate(onAddresses)}><Icon name="pin" /> Saved Addresses</button>
        <button type="button" onClick={() => navigate(onPreferences)}><Icon name="sliders" /> Profile &amp; Preferences</button>
      </nav>
      <button className="account-signout" type="button" disabled={busy} onClick={() => navigate(onSwitchAccount)}>
        <Icon name="logout" /> Switch Account / Sign out
      </button>
    </div>}
  </div>;
}
