import { resolveUserFromRequest } from "@/lib/auth";
import { chatRequestSchema } from "@/lib/chat-protocol";
import { chatStream, prepareChat } from "@/lib/chat-service";
import { readJson, respond } from "@/lib/http";
import { withCatalogSearch } from "@/lib/chat-search-headers";
import { voiceSearchQuery } from "@/lib/voice-search-query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const parsed = await readJson(request, chatRequestSchema);
    const chat = prepareChat(user, parsed);
    const response = chatStream(request, chat.user, chat.input, request.headers.get("X-Genie-Agent") === "local");
    const query = voiceSearchQuery(parsed.messages.at(-1)?.text ?? "", chat.input.language);
    return withCatalogSearch(response, chat.user, query);
  });
}
