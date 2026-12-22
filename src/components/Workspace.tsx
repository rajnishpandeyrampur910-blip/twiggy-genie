"use client";

import { useEffect, useState } from "react";
import { useWorkspace, type Workspace as WorkspaceState } from "@/hooks/useWorkspace";
import { useCatalogResource } from "@/hooks/useCatalogResource";
import type { PublicUser } from "@/lib/ui-types";
import type { StudioRestaurant } from "@/lib/studio-catalog-types";
import { Navbar } from "./Navbar";
import { GenieHero } from "./GenieHero";
import { GenieChat } from "./GenieChat";
import { CatalogExplorer } from "./CatalogExplorer";
import { CartAndOrdersDrawer } from "./CartAndOrdersDrawer";
import { AuthEntry, EntryLoading } from "./AuthEntry";
import { ProfileModal } from "./ProfileModal";
import { GroupCartPanel } from "./GroupCartPanel";
import { ProfileDrawer } from "./ProfileDrawer";
import { CompleteProfileModal } from "./CompleteProfileModal";

export function Workspace({ demoEnabled }: { demoEnabled: boolean }) {
  const workspace = useWorkspace();
  const [authError, setAuthError] = useState("");
  const [catalogRevision, setCatalogRevision] = useState(0);
  const catalogScope = JSON.stringify([workspace.user?.id, workspace.user?.city, workspace.user?.diet,
    workspace.user?.allergens, workspace.user?.defaultBudget, workspace.user?.lat, workspace.user?.lng, catalogRevision]);
  const catalog = useCatalogResource<{ restaurants: StudioRestaurant[] }>(
    workspace.ready && workspace.user ? "/api/catalog/studio" : null, catalogScope);
  useEffect(() => {
    if (!workspace.ready) return;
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
        const message = messages[error] ?? "Google sign-in could not be completed. Please try again.";
        if (workspace.user) workspace.notify(message); else setAuthError(message);
      }
      if (error || url.searchParams.has("accountSetup")) {
        url.searchParams.delete("authError"); url.searchParams.delete("accountSetup");
        window.history.replaceState(null, "", url);
      }
    });
    return () => { cancelled = true; };
  }, [workspace.ready, workspace.user, workspace.notify]);

  async function switchAccount() {
    if (await workspace.logout()) setAuthError("");
  }

  if (!workspace.ready) return <EntryLoading>Checking your session…</EntryLoading>;
  if (workspace.sessionError) return <main className="auth-entry"><div className="auth-entry-card">
    <h1>Couldn’t check your session</h1><p className="muted" role="alert">Check your connection and try again.</p>
    <div className="entry-actions"><button className="button button-primary" onClick={workspace.retrySession}>Try again</button></div>
  </div></main>;
  if (!workspace.user) return <AuthEntry workspace={workspace} demoEnabled={demoEnabled} error={authError} />;
  return <OrderingStudio key={workspace.user.id} workspace={workspace} user={workspace.user}
    restaurants={catalog.data?.restaurants ?? []} catalogLoading={catalog.loading} catalogError={catalog.error}
    retryCatalog={() => setCatalogRevision((n) => n + 1)} onSwitchAccount={() => void switchAccount()} />;
}

function OrderingStudio({ workspace, user, restaurants, catalogLoading, catalogError, retryCatalog, onSwitchAccount }: {
  workspace: WorkspaceState; user: PublicUser; restaurants: StudioRestaurant[]; catalogLoading: boolean;
  catalogError?: string; retryCatalog: () => void; onSwitchAccount: () => void;
}) {
  const [modal, setModal] = useState<"profile" | "mcp" | "addresses" | null>(null);
  const [catalogSearch, setCatalogSearch] = useState<{ query: string; scope?: string; revision: number } | null>(null);
  return <>
    <main className="workspace studio">
      <GenieHero>
        <Navbar user={user} busy={workspace.busy} onProfile={() => setModal("profile")} onMcp={() => setModal("mcp")}
          onAddresses={() => setModal("addresses")} onSwitchAccount={onSwitchAccount} />
      </GenieHero>
      <GroupCartPanel workspace={workspace} />
      <GenieChat workspace={workspace}
        onSearchQuery={(query, scope) => setCatalogSearch((previous) => ({ query, scope, revision: (previous?.revision ?? 0) + 1 }))} />
      <div className="workspace-grid">
        {catalogLoading ? <section className="panel catalog-loading" role="status">Loading the catalog…</section> :
          catalogError ? <section className="panel catalog-loading"><p role="alert">{catalogError}</p>
            <button className="button button-quiet" onClick={retryCatalog}>Try again</button></section> :
            <CatalogExplorer restaurants={restaurants} workspace={workspace} catalogSearch={catalogSearch} />}
        <CartAndOrdersDrawer restaurants={restaurants} workspace={workspace} />
      </div>
      <footer className="workspace-footer"><span>Twiggy Genie</span><a href="/food/CREDITS.md">Food photo credits</a></footer>
    </main>
    {(modal === "profile" || modal === "addresses") && workspace.user &&
      <ProfileDrawer key={modal} workspace={workspace} initial={modal === "addresses" ? "addresses" : "home"}
        onClose={() => setModal(null)} onLogout={onSwitchAccount} />}
    {modal === "mcp" && workspace.user && <ProfileModal workspace={workspace} initialTab="mcp" onClose={() => setModal(null)} />}
    {workspace.user && !workspace.user.profileComplete && <CompleteProfileModal workspace={workspace} />}
    {workspace.notice && <div className="toast" role="status">{workspace.notice}</div>}
  </>;
}
