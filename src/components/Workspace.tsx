"use client";

import { useEffect, useState } from "react";
import { useWorkspace } from "@/hooks/useWorkspace";
import type { CatalogRestaurant } from "@/lib/ui-types";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo-account";
import { Navbar } from "./Navbar";
import { GenieHero } from "./GenieHero";
import { GenieChat } from "./GenieChat";
import { CatalogExplorer } from "./CatalogExplorer";
import { CartAndOrdersDrawer } from "./CartAndOrdersDrawer";
import { AuthModal } from "./AuthModal";
import { ProfileModal } from "./ProfileModal";
import { Icon } from "./Icon";
import { GroupCartPanel } from "./GroupCartPanel";
import { ProfileDrawer } from "./ProfileDrawer";
import { CompleteProfileModal } from "./CompleteProfileModal";

export function Workspace({ restaurants, demoEnabled }: { restaurants: CatalogRestaurant[]; demoEnabled: boolean }) {
  const workspace = useWorkspace();
  const [modal, setModal] = useState<"auth" | "profile" | "mcp" | "addresses" | null>(null);
  const [authError, setAuthError] = useState("");
  const [catalogSearch, setCatalogSearch] = useState<{ query: string; scope?: string; revision: number } | null>(null);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const url = new URL(window.location.href);
      const error = url.searchParams.get("authError");
      if (error) {
        const messages: Record<string, string> = {
          google_unconfigured: "Google sign-in is not configured on this server.",
          account_exists: "An account with this email already exists. Sign in first, then link Google in Edit Profile.",
          google_in_use: "This Google account is already linked to another account.",
        };
        setAuthError(messages[error] ?? "Google sign-in could not be completed. Please try again.");
        setModal("auth");
      }
      if (error || url.searchParams.has("accountSetup")) {
        url.searchParams.delete("authError"); url.searchParams.delete("accountSetup");
        window.history.replaceState(null, "", url);
      }
    });
    return () => { cancelled = true; };
  }, []);
  const openAccount = (tab: "profile" | "mcp" | "addresses") => setModal(workspace.user ? tab : "auth");
  async function switchAccount() {
    if (await workspace.logout()) { setCatalogSearch(null); setModal("auth"); }
  }
  return <>
    <Navbar user={workspace.user} busy={workspace.busy || !workspace.ready} demoEnabled={demoEnabled}
      onDemo={() => void workspace.authenticate(DEMO_EMAIL, DEMO_PASSWORD)}
      onAuth={() => setModal("auth")} onProfile={() => openAccount("profile")} onMcp={() => openAccount("mcp")}
      onAddresses={() => openAccount("addresses")} onSwitchAccount={() => void switchAccount()} />
    <main className="workspace">
      <GenieHero />
      <GroupCartPanel workspace={workspace} />
      <div className="workspace-heading"><div><span className="eyebrow">WORKSPACE</span><h2>Ordering studio</h2></div>
        <span className="workspace-status"><Icon name="shield" /> Guardrails active</span></div>
      <div className="workspace-grid">
        <GenieChat key={`chat:${workspace.user?.id ?? "guest"}`} workspace={workspace} onAuth={() => setModal("auth")}
          onSearchQuery={(query, scope) => setCatalogSearch((previous) => ({ query, scope, revision: (previous?.revision ?? 0) + 1 }))} />
        <CatalogExplorer key={`catalog:${workspace.user?.id ?? "guest"}`} restaurants={restaurants} workspace={workspace} onAuth={() => setModal("auth")}
          catalogSearch={catalogSearch} />
        <CartAndOrdersDrawer restaurants={restaurants} workspace={workspace} onAuth={() => setModal("auth")} />
      </div>
      <footer className="workspace-footer"><span>Twiggy Genie</span><span>AI food ordering · MCP workspace</span></footer>
    </main>
    {modal === "auth" && <AuthModal workspace={workspace} demoEnabled={demoEnabled} initialError={authError} onClose={() => { setModal(null); setAuthError(""); }} />}
    {(modal === "profile" || modal === "addresses") && workspace.user &&
      <ProfileDrawer key={modal} workspace={workspace} initial={modal === "addresses" ? "addresses" : "home"}
        onClose={() => setModal(null)} onLogout={() => void switchAccount()} />}
    {modal === "mcp" && workspace.user && <ProfileModal workspace={workspace} initialTab="mcp" onClose={() => setModal(null)} />}
    {workspace.user && !workspace.user.profileComplete && <CompleteProfileModal workspace={workspace} />}
    {workspace.notice && <div className="toast" role="status">{workspace.notice}</div>}
  </>;
}
