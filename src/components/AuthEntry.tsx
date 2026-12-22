"use client";

import type { Workspace } from "@/hooks/useWorkspace";
import { AuthForm } from "./AuthForm";
import { Icon } from "./Icon";

export function AuthEntry({ workspace, demoEnabled, error }: { workspace: Workspace; demoEnabled: boolean; error: string }) {
  return <main className="auth-entry">
    <div className="auth-entry-card">
      <div className="auth-entry-brand">
        <span className="brand-mark"><Icon name="sparkle" /></span>
        <div><strong>Twiggy Genie</strong><small>Food ordering</small></div>
      </div>
      <div className="auth-entry-heading"><h1>Sign in to Twiggy Genie</h1>
        <p>Access your meal preferences, cart and orders.</p></div>
      {error && <p className="inline-error" role="alert">{error}</p>}
      <AuthForm workspace={workspace} demoEnabled={demoEnabled} />
    </div>
  </main>;
}

export function EntryLoading({ children }: { children: string }) {
  return <main className="auth-entry"><div className="entry-loading" role="status">
    <span className="brand-mark"><Icon name="sparkle" /></span><span>{children}</span>
  </div></main>;
}
