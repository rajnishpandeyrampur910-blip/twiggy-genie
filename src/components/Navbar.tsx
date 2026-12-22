import type { PublicUser } from "@/lib/ui-types";
import { Icon } from "./Icon";
import { AccountPill } from "./AccountPill";

export function Navbar({ user, busy, demoEnabled, onDemo, onAuth, onProfile, onMcp, onAddresses, onSwitchAccount }: {
  user: PublicUser | null; busy: boolean; demoEnabled: boolean; onDemo: () => void; onAuth: () => void;
  onProfile: () => void; onMcp: () => void; onAddresses: () => void; onSwitchAccount: () => void;
}) {
  return <header className="topbar">
    <div className="topbar-inner">
      <div className="brand">
        <span className="brand-mark"><Icon name="sparkle" /></span>
        <div><strong>Twiggy Genie</strong><small>FOOD COMMERCE</small></div>
      </div>
      <div className="nav-actions">
        {user ? <>
          <div className="user-chips">
            <span><Icon name="pin" />{user.city}</span>
            <span><Icon name="leaf" />{user.diet}</span>
            <span className="allergen-chip"><Icon name="shield" />{user.allergens.length ? user.allergens.join(", ") : "No allergens"}</span>
            <span><Icon name="wallet" />₹{user.defaultBudget}</span>
          </div>
        </> : <>
          <button className="button button-quiet" onClick={onAuth}><Icon name="user" />Sign in</button>
          {demoEnabled && <button className="button button-primary" onClick={onDemo} disabled={busy}><Icon name="sparkle" />Demo login</button>}
        </>}
        <button className="nav-icon" onClick={onProfile} title="Your profile" aria-label="Your profile"><Icon name="sliders" /><span>Profile</span></button>
        <button className="nav-icon" onClick={onMcp} title="MCP connection" aria-label="MCP connection"><Icon name="plug" /><span>MCP</span></button>
        {user && <AccountPill user={user} busy={busy} onAddresses={onAddresses}
          onPreferences={onProfile} onSwitchAccount={onSwitchAccount} />}
      </div>
    </div>
  </header>;
}
