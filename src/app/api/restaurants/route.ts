import { z } from "zod";
import { resolveUserFromRequest } from "@/lib/auth";
import { searchRestaurants } from "@/lib/commerce";
import { searchInput } from "@/lib/commerce-schemas";
import { respond } from "@/lib/http";

const querySchema = searchInput.extend({ limit: z.coerce.number().int().min(1).max(100).optional() });

export function GET(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const params = new URL(request.url).searchParams;
    const query = querySchema.parse(Object.fromEntries(params));
    return searchRestaurants(user, query);
  });
}
