"use client";

import { useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { useProfileResource } from "@/hooks/useProfileResource";
import type { RefundList, SavedAddress } from "@/lib/profile-types";
import { accountInitials, isDemoAccount } from "@/lib/demo-account";
import { rupees } from "@/lib/refund-policy";
import { Modal } from "./Modal";
import { Icon, type IconName } from "./Icon";
import { ProfileAddressBook } from "./ProfileAddressBook";
import { ProfileAccountForm } from "./ProfileAccountForm";
import { ProfileOrders, ProfileRefunds, ProfileWishlist } from "./ProfileActivity";
import { ProfileSupport } from "./ProfileSupport";
import { RefundPolicy } from "./RefundPolicy";

type ProfileView = "home" | "orders" | "support" | "wishlist" | "refunds" | "addresses" | "edit" | "payments" | "policy";
const links: { view: ProfileView; label: string; icon: IconName }[] = [
  { view: "refunds", label: "Your Refunds", icon: "receipt" },
  { view: "wishlist", label: "Your Wishlist", icon: "star" },
  { view: "addresses", label: "Saved Addresses", icon: "pin" },
  { view: "edit", label: "Edit Profile", icon: "user" },
  { view: "payments", label: "Payment Management", icon: "wallet" },
  { view: "policy", label: "Cancellation & Refund Policy", icon: "shield" },
];

function ProfileHome({ workspace, navigate }: { workspace: Workspace; navigate: (v: ProfileView) => void }) {
  const user = workspace.user!;
  const refunds = useProfileResource<RefundList>("/api/profile/refunds");
  const addresses = useProfileResource<{ addresses: SavedAddress[] }>("/api/profile/addresses");
  const demo = isDemoAccount(user.email);
  return <>
    <div className="profile-identity">
      <span className="profile-avatar">{accountInitials(user.name, user.email || user.phone || "")}</span>
      <div><strong>{demo ? "Demo User" : user.name}</strong><p>{[user.phone && `+91 ${user.phone}`, user.email].filter(Boolean).join(" · ")}</p>
        <small>{demo ? "Demo Account" : "Personal Account"}</small></div>
    </div>
    <div className="profile-quick-actions">
      {([{ view: "orders", label: "Your Orders", icon: "receipt" }, { view: "support", label: "Help & Support", icon: "chat" },
        { view: "wishlist", label: "Your Wishlist", icon: "star" }] as const).map((a) =>
        <button key={a.view} onClick={() => navigate(a.view)}><Icon name={a.icon} />{a.label}</button>)}
    </div>
    <button className="money-center" onClick={() => navigate("refunds")}>
      <span><Icon name="wallet" /><strong>Money Center</strong></span>
      <small>Genie Cash &amp; Refunds Balance</small>
      <b>{refunds.data ? rupees(refunds.data.balancePaise) : refunds.error ? "Unavailable" : "Loading…"}</b>
    </button>
    <h3 className="profile-group-title">Your Information</h3>
    <div className="profile-links">{links.map((l) => <button key={l.view} onClick={() => navigate(l.view)}>
      <Icon name={l.icon} /><span>{l.label}</span>
      {l.view === "addresses" && addresses.data && <b className="count-badge">{addresses.data.addresses.length}</b>}
      <Icon name="chevron" />
    </button>)}</div>
  </>;
}

export function ProfileDrawer({ workspace, initial = "home", onClose, onLogout }: {
  workspace: Workspace; initial?: ProfileView; onClose: () => void; onLogout: () => void;
}) {
  const [view, setView] = useState<ProfileView>(initial);
  const balance = useProfileResource<RefundList>("/api/profile/refunds");
  return <Modal title="Your Profile" variant="drawer" onClose={onClose}>
    {view !== "home" && <button className="text-action profile-back" onClick={() => setView("home")}>← Profile</button>}
    {view === "home" && <ProfileHome workspace={workspace} navigate={setView} />}
    {view === "orders" && <ProfileOrders workspace={workspace} />}
    {view === "support" && <ProfileSupport workspace={workspace} />}
    {view === "wishlist" && <ProfileWishlist workspace={workspace} />}
    {view === "refunds" && <ProfileRefunds />}
    {view === "addresses" && <ProfileAddressBook workspace={workspace} />}
    {view === "edit" && <ProfileAccountForm workspace={workspace} />}
    {view === "policy" && <section className="profile-section"><p className="eyebrow">GENERAL INFO / REFUND POLICY</p><RefundPolicy /></section>}
    {view === "payments" && <section className="profile-section"><h3>Payment Management</h3>
      <div className="profile-list-card"><strong>Genie Cash</strong><p>{balance.data ? rupees(balance.data.balancePaise) : "Balance unavailable"}</p></div>
      <p className="muted">No payment cards are stored. Refunds are credited to Genie Cash.</p>
      <button className="text-action" onClick={() => setView("refunds")}>View refunds</button>
    </section>}
    <div className="profile-logout"><button className="button button-quiet full" disabled={workspace.busy} onClick={onLogout}>
      <Icon name="logout" /> Log Out</button></div>
  </Modal>;
}
