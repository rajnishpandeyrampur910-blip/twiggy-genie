import { resolveUserFromRequest } from "@/lib/auth";
import { addToCart, clearCart, setCartQuantity, viewCart } from "@/lib/commerce";
import { addInput, quantityInput } from "@/lib/commerce-schemas";
import { readJson, respond } from "@/lib/http";

export function GET(request: Request) {
  return respond(request, async () => viewCart(await resolveUserFromRequest(request)));
}

export function POST(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const input = await readJson(request, addInput);
    return addToCart(user, input.dishId, input.quantity);
  });
}

export function DELETE(request: Request) {
  return respond(request, async () => clearCart(await resolveUserFromRequest(request)));
}

export function PATCH(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const input = await readJson(request, quantityInput);
    return setCartQuantity(user, input.dishId, input.quantity);
  });
}
