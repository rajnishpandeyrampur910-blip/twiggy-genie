import { resolveUserFromRequest } from "@/lib/auth";
import { phoneInput, sendPhoneCode } from "@/lib/phone-auth";
import { readJson, respond } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => {
    const input = await readJson(request, phoneInput);
    return sendPhoneCode(input.phone, input.link ? await resolveUserFromRequest(request) : null);
  });
}
