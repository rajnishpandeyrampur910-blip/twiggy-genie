import type { PublicUser } from "@/lib/ui-types";
import { Icon } from "./Icon";
import { AccountPill } from "./AccountPill";

export function Navbar({ user, busy, onProfile, onMcp, onAddresses, onSwitchAccount }: {
  user: PublicUser; busy: boolean;
  onProfile: () => void; onMcp: () => void; onAddresses: () => void; onSwitchAccount: () => void;
}) {
  return <nav className="studio-nav" aria-label="Account and preferences">
    <div className="user-chips">
      <span><Icon name="pin" /><small>City</small> {user.city}</span>
      <span><Icon name="leaf" /><small>Diet</small> {user.diet}</span>
      <span><Icon name="shield" /><small>Allergies</small> {user.allergens.length ? user.allergens.join(", ") : "None"}</span>
      <span><Icon name="wallet" /><small>Budget</small> ₹{user.defaultBudget.toLocaleString("en-IN")}</span>
    </div>
    <div className="nav-actions">
      <button className="nav-icon" onClick={onProfile} aria-label="Your profile"><Icon name="sliders" /><span>Profile</span></button>
      <button className="nav-icon" onClick={onMcp} aria-label="MCP connection"><Icon name="plug" /><span>MCP</span></button>
      <AccountPill user={user} busy={busy} onAddresses={onAddresses}
        onPreferences={onProfile} onSwitchAccount={onSwitchAccount} />
    </div>
  </nav>;
}
