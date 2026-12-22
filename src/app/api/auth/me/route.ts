import { publicUser, resolveUserFromRequest } from "@/lib/auth";
import { respond } from "@/lib/http";

export function GET(request: Request) {
  return respond(request, async () => ({ user: publicUser(await resolveUserFromRequest(request)) }));
}
