import { resolveUserFromRequest } from "@/lib/auth";
import { respond } from "@/lib/http";
import { listStudioRestaurants } from "@/lib/studio-catalog";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return respond(request, async () => ({ restaurants: await listStudioRestaurants(await resolveUserFromRequest(request)) }));
}
