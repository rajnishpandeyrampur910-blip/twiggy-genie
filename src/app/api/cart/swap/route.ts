import { z } from "zod";
import { resolveUserFromRequest } from "@/lib/auth";
import { swapCartDish } from "@/lib/cart-actions";
import { idSchema } from "@/lib/commerce-schemas";
import { readJson, respond } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const { fromId, toId } = await readJson(request, z.strictObject({ fromId: idSchema, toId: idSchema }));
    return swapCartDish(user, fromId, toId);
  });
}
