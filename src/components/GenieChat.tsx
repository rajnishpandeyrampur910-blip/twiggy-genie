"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useChat } from "@/hooks/useChat";
import { useSpeechDictation } from "@/hooks/useSpeechDictation";
import { detectVoiceLanguage } from "@/lib/detect-voice-language";
import type { Workspace } from "@/hooks/useWorkspace";
import { Icon } from "./Icon";
import { OrderPreviewCard } from "./OrderPreviewCard";
import { RecommendationCard } from "./RecommendationCard";
import { RecommendationComboFooter } from "./RecommendationComboFooter";
import { ToolTrace } from "./ToolTrace";
import { MealPlanCard } from "./MealPlanCard";
import { ChatOrderStatus } from "./ChatOrderStatus";
import { CancellationCard } from "./OrderSupportActions";

const starters = [
  "Veg lunch under ₹300",
  "Find meal under ₹300 (No peanuts)",
  "Plan a ₹700 party combo for 3 friends",
  "Show top-rated South Indian meals",
];

export function GenieChat({ workspace, onSearchQuery }: {
  workspace: Workspace; onSearchQuery?: (query: string, scope?: string) => void;
}) {
  const { messages, streaming, error, send, attachOrder } = useChat((order) => {
    if (order) workspace.recordOrder(order);
    else void workspace.refreshCart();
  }, onSearchQuery);
  const [draft, setDraft] = useState("");
  const dictation = useSpeechDictation(draft, setDraft);
  const visibleDraft = draft;
  const bottom = useRef<HTMLDivElement>(null);
  const composerInput = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const input = composerInput.current;
    if (!input) return;
    const resize = () => {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 74) + "px";
    };
    resize();
    let width = input.clientWidth;
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
      if (input.clientWidth !== width) { width = input.clientWidth; resize(); }
    });
    observer?.observe(input);
    window.addEventListener("resize", resize);
    return () => { observer?.disconnect(); window.removeEventListener("resize", resize); };
  }, [visibleDraft]);
  useEffect(() => { if (messages.length) bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages]);
  function sendPrompt(text: string) {
    dictation.cancel();
    setDraft("");
    void send(text, detectVoiceLanguage(text, "en-IN"));
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!visibleDraft.trim() || streaming) return;
    sendPrompt(visibleDraft);
  }
  return <section className="panel chat-panel" aria-label="Genie chat">
    <div className="panel-heading">
      <span className="heading-icon green"><Icon name="chat" /></span>
      <div><h2>Genie Chat</h2><p>Your ordering assistant</p></div>
      <div className="chat-header-actions">
        <span className="heading-badge"><span className="status-dot" /> Genie</span>
      </div>
    </div>
    <div className="chat-scroll">
      {!messages.length && <div className="chat-welcome">
        <div className="welcome-intro">
          <div className="welcome-icon"><Icon name="sparkle" /></div>
          <div><h3>Hi, I’m Genie.</h3>
            <p>Tell me what you’re craving. I’ll find a meal that fits your preferences and budget.</p></div>
        </div>
        <div className="starter-label">TRY ASKING</div>
        <div className="starter-list">{starters.map((s) => <button key={s} onClick={() => sendPrompt(s)}>
          <span>{s}</span><Icon name="chevron" /></button>)}</div>
      </div>}
      {messages.map((m) => <div className={`message message-${m.role}`} key={m.id} lang={m.language}>
        <div className="message-label">{m.role === "user" ? "You" : "Genie"}</div>
        {!!m.traces?.length && <ToolTrace traces={m.traces} />}
        {m.text && <div className="message-text">{m.text}</div>}
        {[...new Map((m.recommendations ?? []).map((r) => [r.dishId, r])).values()].map((r) => <RecommendationCard key={r.dishId} recommendation={r}
          busy={workspace.busy} onAdd={workspace.addDish} workspace={workspace} />)}
        {m.recommendations && m.recommendations.length > 1 && <RecommendationComboFooter
          key={m.recommendations.map((r) => r.dishId).join(",")} recommendations={m.recommendations}
          workspace={workspace} streaming={streaming && m.id === messages.at(-1)?.id} />}
        {m.previews?.map((p) => <OrderPreviewCard key={p.confirmationId} preview={p} onPlace={async (id, high) => {
          const order = await workspace.place(id, high);
          if (order) attachOrder(m.id, order);
          return order;
        }} />)}
        {m.plans?.map((plan) => <MealPlanCard key={plan.restaurantId} plan={plan} workspace={workspace} />)}
        {m.cancellations?.map((quote) => <CancellationCard key={quote.orderId} quote={quote} workspace={workspace} />)}
        {m.orders?.map((order) => <ChatOrderStatus key={order.orderId} initial={order} workspace={workspace} />)}
      </div>)}
      {streaming && <div className="stream-indicator">Genie is working<span>…</span></div>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      <div ref={bottom} />
    </div>
    <div className="composer">
      <form onSubmit={submit} className="composer-field">
        <textarea ref={composerInput} aria-label="Message Genie" placeholder="Ask Genie about a meal..." rows={1} value={visibleDraft.slice(0, 6000)} maxLength={6000}
          onChange={(e) => { dictation.cancel(); setDraft(e.target.value); }} onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
          }} />
        <div className="composer-toolbar">
          <div className="composer-buttons">
            <span className="mic-tooltip" title={dictation.supported ? (dictation.listening ? "Stop dictation" : "Dictate a message") :
              "Browser dictation requires a supported browser over HTTPS or localhost."}>
              <button className={"mic-button" + (dictation.listening ? " listening" : "")} type="button"
                disabled={!dictation.supported || streaming} aria-label={dictation.listening ? "Stop dictation" : "Start dictation"}
                aria-pressed={dictation.listening} onClick={dictation.toggle}>
                <Icon name="mic" />
              </button>
            </span>
            <button className="send-button" type="submit" disabled={streaming || !visibleDraft.trim()} aria-label="Send message"><Icon name="send" /></button>
          </div>
        </div>
      </form>
      {dictation.notice && <p className="voice-notice" role="status">{dictation.notice}</p>}
      <div className="composer-foot"><span><Icon name="shield" /> Preferences enforced</span><span>Enter to send</span></div>
    </div>
  </section>;
}
