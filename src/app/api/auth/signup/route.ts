import { signup, signupInput } from "@/lib/accounts";
import { readJson, respond, sessionResponse } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => {
    const result = await signup(await readJson(request, signupInput));
    return sessionResponse(result.userId, { user: result.user, mcpToken: result.mcpToken });
  });
}
