import { googleCallback } from "@/lib/google-auth";
import { respond } from "@/lib/http";

export function GET(request: Request) {
  return respond(request, () => googleCallback(request));
}
