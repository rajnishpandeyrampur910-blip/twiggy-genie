import { logoutResponse, respond } from "@/lib/http";

export function POST(request: Request) {
  return respond(request, async () => logoutResponse());
}
