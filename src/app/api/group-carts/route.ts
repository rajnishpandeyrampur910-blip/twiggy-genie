import { resolveUserFromRequest } from "@/lib/auth";
import { createGroupCart } from "@/lib/group-carts";
import { respond } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => createGroupCart(await resolveUserFromRequest(request)));
}
