import { resolveUserFromRequest } from "@/lib/auth";
import { cancellationQuote } from "@/lib/commerce";
import { idSchema } from "@/lib/commerce-schemas";
import { respond } from "@/lib/http";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return respond(request, async () => cancellationQuote(await resolveUserFromRequest(request), idSchema.parse((await context.params).id)));
}
