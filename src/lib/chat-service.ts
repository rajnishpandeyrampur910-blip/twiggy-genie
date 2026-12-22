import "server-only";
import type { UserContext } from "./auth";
import type { ChatEvent, ChatRequest } from "./chat-protocol";
import { agentEvent, hasGeminiKey, runAgent } from "./agent";
import { runShortcut } from "./agent-shortcuts";
import { detectVoiceLanguage, isRomanized } from "./detect-voice-language";
import { GeminiProviderError, logGeminiError } from "./gemini";
import { runLocalAgent } from "./local-agent";
import { requestUser } from "./request-constraints";
import { localMessage } from "./voice-messages";
import { friendlySmallTalk } from "./friendly-small-talk";

type Emit = (event: ChatEvent) => void;

export function prepareChat(user: UserContext, request: ChatRequest) {
  const text = request.messages.at(-1)?.text ?? "";
  return {
    user: requestUser(user, text),
    input: { ...request, language: detectVoiceLanguage(text, request.language ?? "en-IN") },
  };
}

export async function runChat(user: UserContext, input: ChatRequest, emit: Emit, signal: AbortSignal, localOnly = false) {
  const completed = new Set<string>();
  let streamedText = false;
  const publish: Emit = (event) => {
    if (signal.aborted) return;
    if (event.type === "text_delta") streamedText = true;
    if (event.type === "tool_result" && event.ok) completed.add(event.name);
    emit(event);
  };
  try {
    const smallTalk = friendlySmallTalk(input.messages.at(-1)?.text ?? "", input.language ?? "en-IN");
    if (smallTalk) { publish({ type: "text_delta", text: smallTalk }); return; }
    if (await runShortcut(user, input, publish, signal)) return;
    if (hasGeminiKey() && !localOnly) {
      try {
        publish({ type: "agent_mode", mode: "gemini" });
        await runAgent(user, input, publish, signal);
        return;
      } catch (error) {
        if (signal.aborted) return;
        if (!(error instanceof GeminiProviderError)) {
          await logGeminiError(error, process.env.GEMINI_API_KEY?.trim(), "Genie agent failed");
        }
        if (streamedText) publish({ type: "text_reset" });
      }
    }
    publish({ type: "agent_mode", mode: "local" });
    await runLocalAgent(user, input, publish, signal, completed);
  } catch (error) {
    if (signal.aborted) return;
    await logGeminiError(error, process.env.GEMINI_API_KEY?.trim(), "Local Genie fallback failed");
    const language = input.language ?? "en-IN";
    publish({ type: "text_delta", text: localMessage(language, "actionError", {},
      isRomanized(input.messages.at(-1)?.text ?? "", language)) });
  }
}

export function chatStream(request: Request, user: UserContext, input: ChatRequest, localOnly = false) {
  const abort = new AbortController();
  const signal = AbortSignal.any([request.signal, abort.signal]);
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      void runChat(user, input, (event) => controller.enqueue(encoder.encode(agentEvent(event))), signal, localOnly)
        .then(() => { if (!signal.aborted) controller.close(); },
          (error: unknown) => { if (!signal.aborted) controller.error(error); });
    },
    cancel() { abort.abort(); },
  });
  return new Response(stream, { headers: {
    "Content-Type": "application/x-ndjson; charset=utf-8",
    "Cache-Control": "no-store, no-transform",
    "X-Accel-Buffering": "no",
  } });
}
