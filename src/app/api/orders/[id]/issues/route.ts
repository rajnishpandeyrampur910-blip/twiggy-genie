import { resolveUserFromRequest } from "@/lib/auth";
import { reportOrderIssue } from "@/lib/commerce";
import { idSchema } from "@/lib/commerce-schemas";
import { issueInput } from "@/lib/refund-ledger";
import { readJson, respond } from "@/lib/http";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return respond(request, async () => reportOrderIssue(await resolveUserFromRequest(request),
    idSchema.parse((await context.params).id), await readJson(request, issueInput)));
}
