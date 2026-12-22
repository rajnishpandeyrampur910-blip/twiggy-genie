import { googleStart } from "@/lib/google-auth";
import { respond } from "@/lib/http";
import { requestOrigin } from "@/lib/auth";
import { CommerceError } from "@/lib/errors";
import { NextResponse } from "next/server";

export function GET(request: Request) {
  return respond(request, async () => {
    try { return await googleStart(request, false); }
    catch (error) {
      if (error instanceof CommerceError && error.code === "GOOGLE_UNCONFIGURED") {
        return NextResponse.redirect(new URL("/?authError=google_unconfigured", requestOrigin(request)));
      }
      throw error;
    }
  });
}
export function POST(request: Request) {
  return respond(request, () => googleStart(request, true));
}
