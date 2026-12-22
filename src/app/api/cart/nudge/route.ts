import { resolveUserFromRequest } from "@/lib/auth";
import { cartSavings } from "@/lib/cart-insights";
import { respond } from "@/lib/http";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return respond(request, async () => ({ nudge: await cartSavings(await resolveUserFromRequest(request)) }));
}
