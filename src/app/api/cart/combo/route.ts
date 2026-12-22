import { resolveUserFromRequest } from "@/lib/auth";
import { addComboToCart } from "@/lib/cart-actions";
import { comboInput } from "@/lib/group-cart-types";
import { readJson, respond } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const input = await readJson(request, comboInput);
    return addComboToCart(user, input.items, input.maxTotal);
  });
}
