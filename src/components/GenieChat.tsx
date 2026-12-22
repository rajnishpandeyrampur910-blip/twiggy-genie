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
  const input = useRef<HTMLTextAreaElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!input.current) return;
    input.current.style.height = "auto";
    input.current.style.height = Math.min(input.current.scrollHeight, 74) + "px";
  }, [draft]);
  useEffect(() => {
    if (scrollArea.current) scrollArea.current.scrollTop = scrollArea.current.scrollHeight;
  }, [messages, streaming]);

  function sendPrompt(text: string) {
    if (streaming || !text.trim()) return;
    dictation.cancel();
    setDraft("");
    void send(text, detectVoiceLanguage(text, "en-IN"));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    sendPrompt(draft);
  }
  return <section className="panel chat-panel studio-chat" aria-label="Genie chat">
    <div className="studio-chat-top">
      <div className="studio-chat-suggestions">
        <div className="studio-chat-title"><span className="heading-icon green"><Icon name="sparkle" /></span>
          <div><h2>Genie Chat</h2><span className="heading-badge"><span className="status-dot" /> Genie</span></div></div>
        <div className="starter-list" aria-label="Suggested prompts">{starters.map((prompt) =>
          <button key={prompt} disabled={streaming} onClick={() => sendPrompt(prompt)}>{prompt}</button>)}</div>
      </div>
      <div className="studio-chat-compose">
        <form onSubmit={submit} className="composer-field">
          <textarea ref={input} aria-label="Message Genie" placeholder="Ask Genie about a meal..." rows={1}
            value={draft} maxLength={6000} onChange={(event) => { dictation.cancel(); setDraft(event.target.value); }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault(); event.currentTarget.form?.requestSubmit();
              }
            }} />
          <div className="composer-buttons">
            <span className="mic-tooltip" title={dictation.supported ? (dictation.listening ? "Stop dictation" : "Dictate a message") :
              "Browser dictation requires a supported browser over HTTPS or localhost."}>
              <button className={"mic-button" + (dictation.listening ? " listening" : "")} type="button"
                disabled={!dictation.supported || streaming} aria-label={dictation.listening ? "Stop dictation" : "Start dictation"}
                aria-pressed={dictation.listening} onClick={dictation.toggle}><Icon name="mic" /></button>
            </span>
            <button className="send-button" type="submit" disabled={streaming || !draft.trim()} aria-label="Send message"><Icon name="send" /></button>
          </div>
        </form>
        {dictation.notice && <p className="voice-notice" role="status">{dictation.notice}</p>}
        <div className="composer-foot"><span><Icon name="shield" /> Preferences enforced</span><span>Enter to send</span></div>
      </div>
    </div>
    {(messages.length > 0 || streaming || error) && <div className="chat-scroll" ref={scrollArea}>
      {messages.map((message) => <div className={`message message-${message.role}`} key={message.id} lang={message.language}>
        <div className="message-label">{message.role === "user" ? "You" : "Genie"}</div>
        {!!message.traces?.length && <ToolTrace traces={message.traces} />}
        {message.text && <div className="message-text">{message.text}</div>}
        {[...new Map((message.recommendations ?? []).map((r) => [r.dishId, r])).values()].map((r) =>
          <RecommendationCard key={r.dishId} recommendation={r} busy={workspace.busy} onAdd={workspace.addDish} workspace={workspace} />)}
        {message.recommendations && message.recommendations.length > 1 && <RecommendationComboFooter
          key={message.recommendations.map((r) => r.dishId).join(",")} recommendations={message.recommendations}
          workspace={workspace} streaming={streaming && message.id === messages.at(-1)?.id} />}
        {message.previews?.map((preview) => <OrderPreviewCard key={preview.confirmationId} preview={preview} onPlace={async (id, high) => {
          const order = await workspace.place(id, high);
          if (order) attachOrder(message.id, order);
          return order;
        }} />)}
        {message.plans?.map((plan) => <MealPlanCard key={plan.restaurantId} plan={plan} workspace={workspace} />)}
        {message.cancellations?.map((quote) => <CancellationCard key={quote.orderId} quote={quote} workspace={workspace} />)}
        {message.orders?.map((order) => <ChatOrderStatus key={order.orderId} initial={order} workspace={workspace} />)}
      </div>)}
      {streaming && <div className="stream-indicator">Genie is working<span>…</span></div>}
      {error && <p className="inline-error" role="alert">{error}</p>}
    </div>}
  </section>;
}
