import { resolveUserFromRequest } from "@/lib/auth";
import { listOrders, placeOrder } from "@/lib/commerce";
import { placeInput } from "@/lib/commerce-schemas";
import { readJson, respond } from "@/lib/http";

export function GET(request: Request) {
  return respond(request, async () => listOrders(await resolveUserFromRequest(request)));
}

export function POST(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const input = await readJson(request, placeInput);
    return placeOrder(user, input.confirmationId, input.confirmHighValue);
  });
}
