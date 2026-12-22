import "server-only";
import { randomUUID } from "node:crypto";
import type { UserContext } from "./auth";
import type { ChatEvent, ChatRequest } from "./chat-protocol";
import { agentTools } from "./agent-tools";
import { cancellationQuote, listOrders } from "./commerce";
import { policyMessages } from "./refund-messages";
import { normalizeLocalVoiceQuery } from "./local-voice-query";
import { orderOutput } from "./commerce-schemas";
import { groupRequest, planGroup, planUsual } from "./meal-planner";
import { friendlyShortcut } from "./friendly-shortcuts";
import { isRomanized } from "./detect-voice-language";
import { localMessage } from "./voice-messages";

type Emit = (event: ChatEvent) => void;

export async function runShortcut(user: UserContext, request: ChatRequest, emit: Emit, signal: AbortSignal) {
  const text = request.messages.at(-1)?.text ?? "";
  const language = request.language ?? "en-IN";
  const say = (key: Parameters<typeof friendlyShortcut>[1], values?: Record<string, string | number>) =>
    emit({ type: "text_delta", text: friendlyShortcut(language, key, text, values) });
  const policyQuestion = /\b(?:refunds?|cancellations?|cancel)\b.*\b(?:policy|rules?|fees?|eligibility)\b|\b(?:how|when|what|can I)\b.*\b(?:refunds?|cancel|cancellation)\b|(?:रिफंड|रद्द).*(?:नीति|नियम|कैसे)|(?:রিফান্ড|বাতিল).*(?:নীতি|নিয়ম|কীভাবে)|(?:రిఫండ్|రద్దు).*(?:విధానం|ఎలా)|(?:ரீஃபண்ட்|ரத்து).*(?:கொள்கை|எப்படி)|(?:રિફંડ|રદ).*(?:નીતિ|કેવી રીતે)|(?:ಮರುಪಾವತಿ|ರದ್ದು).*(?:ನೀತಿ|ಹೇಗೆ)|(?:റീഫണ്ട്|റദ്ദാ).*(?:നയം|എങ്ങനെ)|(?:ਰਿਫੰਡ|ਰੱਦ).*(?:ਨੀਤੀ|ਕਿਵੇਂ)|(?:ریفنڈ|منسوخ).*(?:پالیسی|کیسے)/iu.test(text);
  if (policyQuestion) {
    signal.throwIfAborted();
    const lines = policyMessages(language, text);
    emit({ type: "text_delta", text: lines.map((line) => "• " + line).join("\n") });
    return true;
  }
  const normalized = normalizeLocalVoiceQuery(text, language).text;
  if (/\bcancel\b/i.test(normalized) && /\border\b|ऑर्डर|অর্ডার|ఆర్డర్|ஆர்டர்|ઓર્ડર|ಆರ್ಡರ್|ഓർഡർ|ਆਰਡਰ|آرڈر/iu.test(text) &&
    !/\b(?:don.t|do not|never|nahi|nahin|mat)\b|नहीं/u.test(text)) {
    signal.throwIfAborted();
    const id = text.match(/\b(?:order(?:\s+id)?\s*[:#]?\s*|#)([a-z0-9-]{16,})\b/i)?.[1];
    const latest = /\b(latest|last|recent|current)\b/i.test(text);
    const orderId = id ?? (latest ? (await listOrders(user)).orders[0]?.orderId : undefined);
    if (!orderId) {
      emit({ type: "text_delta", text: localMessage(language, "orderId", {}, isRomanized(text, language)) });
      return true;
    }
    const trace = randomUUID();
    emit({ type: "tool_call", id: trace, name: "cancellation_quote", input: { orderId } });
    const quote = await cancellationQuote(user, orderId);
    emit({ type: "tool_result", id: trace, name: "cancellation_quote", ok: true, output: quote });
    const policy = policyMessages(language, text);
    if (quote.allowed) say("cancelReview");
    else if (quote.status === "CANCELLED") say("alreadyCancelled");
    else emit({ type: "text_delta", text: quote.status === "OUT_FOR_DELIVERY" ? policy[2] : policy[3] });
    emit({ type: "cancel_card", quote });
    return true;
  }
  const group = groupRequest(text);
  const usual = /\b(my usual|your usual|usual order|reorder my last order|reorder my usual)\b/i.test(text);
  const recent = /\b(track my (?:latest |last )?order|where is my (?:latest |last )?order|order status)\b/i.test(text) &&
    !/\b[a-z0-9]{16,}\b/i.test(text);
  if (!group && !usual && !recent) return false;
  signal.throwIfAborted();
  if (group && (!group.people || group.people > 12)) {
    say("groupSize");
    return true;
  }
  const name = group ? "plan_group" : usual ? "find_usual" : "list_orders";
  const id = randomUUID();
  emit({ type: "tool_call", id, name, input: group ? { people: group.people, budget: group.budget ?? user.defaultBudget } : {} });
  if (recent && !group && !usual) {
    const { orders } = await listOrders(user);
    emit({ type: "tool_result", id, name, ok: true, output: { count: orders.length } });
    if (!orders.length) { say("noOrders"); return true; }
    const traceId = randomUUID();
    emit({ type: "tool_call", id: traceId, name: "track_order", input: { orderId: orders[0].orderId } });
    const order = orderOutput.parse(await agentTools.track_order.execute(user, { orderId: orders[0].orderId }, undefined));
    emit({ type: "tool_result", id: traceId, name: "track_order", ok: true, output: order });
    emit({ type: "order_status", order });
    say("latest");
    return true;
  }
  const plan = group ? await planGroup(user, group.people!, group.budget) : await planUsual(user);
  emit({ type: "tool_result", id, name, ok: true, output: plan ?? { available: false } });
  if (!plan) {
    say(group ? "groupMissing" : "usualMissing");
    return true;
  }
  if (group) say("groupReady", { people: plan.people ?? group.people!, budget: plan.budget });
  else say("usualReady");
  emit({ type: "meal_plan_card", plan });
  return true;
}
