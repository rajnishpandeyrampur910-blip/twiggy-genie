import { resolveUserFromRequest } from "@/lib/auth";
import { listRefunds } from "@/lib/profile-services";
import { respond } from "@/lib/http";

export function GET(request: Request) {
  return respond(request, async () => listRefunds(await resolveUserFromRequest(request)));
}
