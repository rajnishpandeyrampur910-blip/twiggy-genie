import { resolveUserFromRequest } from "@/lib/auth";
import { trackOrder } from "@/lib/commerce";
import { idSchema } from "@/lib/commerce-schemas";
import { respond } from "@/lib/http";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    return trackOrder(user, idSchema.parse((await context.params).id));
  });
}
