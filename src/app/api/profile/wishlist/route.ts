import { resolveUserFromRequest } from "@/lib/auth";
import { listWishlist, saveWishlist, wishlistInput } from "@/lib/profile-services";
import { readJson, respond } from "@/lib/http";

export function GET(request: Request) {
  return respond(request, async () => listWishlist(await resolveUserFromRequest(request)));
}
export function POST(request: Request) {
  return respond(request, async () => saveWishlist(await resolveUserFromRequest(request), (await readJson(request, wishlistInput)).dishId));
}
export function DELETE(request: Request) {
  return respond(request, async () => saveWishlist(await resolveUserFromRequest(request), (await readJson(request, wishlistInput)).dishId, true));
}
