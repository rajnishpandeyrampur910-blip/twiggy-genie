import { resolveUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { respond } from "@/lib/http";

export function GET(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const account = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { mcpToken: true } });
    return { token: account.mcpToken };
  });
}
