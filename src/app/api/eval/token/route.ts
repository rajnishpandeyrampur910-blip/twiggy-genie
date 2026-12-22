import { createEvalToken, evalInput } from "@/lib/accounts";
import { readJson, respond } from "@/lib/http";
import { evaluationEnabled } from "@/lib/deployment";

export function POST(request: Request) {
  if (!evaluationEnabled()) return Response.json({ error: { code: "NOT_FOUND", message: "Not found." } }, { status: 404 });
  return respond(request, async () => createEvalToken(await readJson(request, evalInput)));
}
