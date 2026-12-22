import { resolveUserFromRequest } from "@/lib/auth";
import { getMenu } from "@/lib/commerce";
import { idSchema } from "@/lib/commerce-schemas";
import { respond } from "@/lib/http";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    return getMenu(user, idSchema.parse((await context.params).id));
  });
}
