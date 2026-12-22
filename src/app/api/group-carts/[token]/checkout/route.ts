import { resolveUserFromRequest } from "@/lib/auth";
import { moveGroupToCart } from "@/lib/group-carts";
import { respond } from "@/lib/http";

export function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  return respond(request, async () => moveGroupToCart((await context.params).token, await resolveUserFromRequest(request)));
}
