import { profileInput, updateProfile } from "@/lib/accounts";
import { resolveUserFromRequest } from "@/lib/auth";
import { readJson, respond } from "@/lib/http";

export function PATCH(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    return { user: await updateProfile(user.id, await readJson(request, profileInput)) };
  });
}
