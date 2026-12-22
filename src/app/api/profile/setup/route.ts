import { resolveUserFromRequest } from "@/lib/auth";
import { completeProfile, setupInput } from "@/lib/profile-services";
import { readJson, respond } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => completeProfile(await resolveUserFromRequest(request), await readJson(request, setupInput)));
}
