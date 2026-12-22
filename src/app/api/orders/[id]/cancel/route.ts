import { resolveUserFromRequest } from "@/lib/auth";
import { cancelOrder } from "@/lib/commerce";
import { idSchema } from "@/lib/commerce-schemas";
import { readJson, respond } from "@/lib/http";
import { cancelInput } from "@/lib/commerce-schemas";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const input = request.headers.get("content-type")?.includes("application/json")
      ? await readJson(request, cancelInput.omit({ orderId: true })) : {};
    return cancelOrder(user, idSchema.parse((await context.params).id), input.confirmedRefundPaise);
  });
}
