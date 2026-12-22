"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { streamChat } from "@/lib/client-api";
import type { ChatEvent, ChatMessage, OrderView } from "@/lib/ui-types";
import type { VoiceLanguage } from "@/lib/voice-languages";

function applyEvent(message: ChatMessage, event: ChatEvent): ChatMessage {
  if (event.type === "text_reset") return { ...message, text: "" };
  if (event.type === "text_delta") return { ...message, text: message.text + event.text };
  if (event.type === "tool_call") return { ...message, traces: [...(message.traces ?? []), { id: event.id, name: event.name, input: event.input }] };
  if (event.type === "tool_result") return { ...message, traces: message.traces?.map((t) => t.id === event.id ? { ...t, output: event.output, ok: event.ok } : t) };
  if (event.type === "preview_card") return { ...message, previews: [...(message.previews ?? []), event.preview] };
  if (event.type === "recommendation_card") return { ...message, recommendations: [...(message.recommendations ?? []), event.recommendation] };
  if (event.type === "order_placed" || event.type === "order_status") return { ...message,
    orders: [...(message.orders ?? []).filter((order) => order.orderId !== event.order.orderId), event.order] };
  if (event.type === "meal_plan_card") return { ...message, plans: [...(message.plans ?? []), event.plan] };
  if (event.type === "cancel_card") return { ...message, cancellations: [...(message.cancellations ?? []), event.quote] };
  return message;
}

export function useChat(onCommerceChange: (order?: OrderView) => void, onSearchQuery?: (query: string, scope?: string) => void) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const change = useRef(onCommerceChange);
  useEffect(() => { change.current = onCommerceChange; }, [onCommerceChange]);
  useEffect(() => () => controller.current?.abort(), []);

  const send = useCallback(async (text: string, language: VoiceLanguage): Promise<void> => {
    const clean = text.trim();
    if (!clean || controller.current) return;
    const user: ChatMessage = { id: crypto.randomUUID(), role: "user", text: clean, language };
    let assistant: ChatMessage = { id: crypto.randomUUID(), role: "assistant", text: "", language, traces: [], previews: [], recommendations: [] };
    const assistantId = assistant.id;
    const history = [...messages, user].filter((m) => m.text.trim()).slice(-30)
      .map(({ role, text: content }) => ({ role, text: content }));
    const initial = assistant;
    setMessages((previous) => [...previous, user, initial]);
    setError(""); setStreaming(true);
    const abort = new AbortController();
    controller.current = abort;
    function event(e: ChatEvent) {
      if (controller.current !== abort || abort.signal.aborted) return;
      if (e.type === "error") { setError(e.message); return; }
      if (e.type === "order_placed") change.current(e.order);
      if (e.type === "tool_result" && e.ok && ["add_to_cart", "place_order"].includes(e.name)) change.current();
      assistant = applyEvent(assistant, e);
      const snapshot = assistant;
      setMessages((previous) => previous.map((m) => {
        if (m.id !== assistantId) return m;
        const added = (m.orders ?? []).filter((order) => !snapshot.orders?.some((o) => o.orderId === order.orderId));
        return added.length ? { ...snapshot, orders: [...(snapshot.orders ?? []), ...added] } : snapshot;
      }));
    }
    try {
      await streamChat({ messages: history, language }, event, abort.signal, onSearchQuery);
    }
    catch (e) { if (!abort.signal.aborted) setError(e instanceof Error ? e.message : "Chat failed."); }
    finally {
      if (controller.current === abort) {
        controller.current = null; setStreaming(false);
      }
    }
  }, [messages, onSearchQuery]);

  const attachOrder = useCallback((messageId: string, order: OrderView) => {
    setMessages((previous) => previous.map((message) => message.id === messageId
      ? { ...message, orders: [...(message.orders ?? []).filter((o) => o.orderId !== order.orderId), order] }
      : message));
  }, []);
  return { messages, streaming, error, send, attachOrder };
}
