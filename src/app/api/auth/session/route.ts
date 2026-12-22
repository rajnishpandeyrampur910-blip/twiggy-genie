import { publicUser, resolveOptionalUser } from "@/lib/auth";
import { CommerceError } from "@/lib/errors";
import { respond } from "@/lib/http";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return respond(request, async () => {
    try {
      const user = await resolveOptionalUser(request);
      return { user: user ? publicUser(user) : null };
    } catch (error) {
      if (error instanceof CommerceError && error.status === 401) return { user: null };
      throw error;
    }
  });
}
