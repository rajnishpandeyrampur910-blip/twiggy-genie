import { resolveUserFromRequest } from "@/lib/auth";
import { previewOrder } from "@/lib/commerce";
import { respond } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => previewOrder(await resolveUserFromRequest(request)));
}
