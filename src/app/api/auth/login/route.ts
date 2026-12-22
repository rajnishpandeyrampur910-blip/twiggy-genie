import { login, loginInput } from "@/lib/accounts";
import { readJson, respond, sessionResponse } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => {
    const result = await login(await readJson(request, loginInput));
    return sessionResponse(result.userId, { user: result.user, mcpToken: result.mcpToken });
  });
}
