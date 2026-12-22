import { resolveUserFromRequest } from "@/lib/auth";
import { verifyPhoneCode, verifyPhoneInput } from "@/lib/phone-auth";
import { readJson, respond, sessionResponse } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => {
    const input = await readJson(request, verifyPhoneInput);
    const result = await verifyPhoneCode(input.challenge, input.code, input.link ? await resolveUserFromRequest(request) : null);
    return sessionResponse(result.userId, { user: result.user });
  });
}
