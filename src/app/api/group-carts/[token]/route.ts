import { resolveOptionalUser } from "@/lib/auth";
import { addGroupItem, groupCartView } from "@/lib/group-carts";
import { groupJoinInput } from "@/lib/group-cart-types";
import { readJson, respond } from "@/lib/http";

type Context = { params: Promise<{ token: string }> };
export const dynamic = "force-dynamic";
export function GET(request: Request, context: Context) {
  return respond(request, async () => groupCartView((await context.params).token, await resolveOptionalUser(request)));
}
export function POST(request: Request, context: Context) {
  return respond(request, async () => addGroupItem((await context.params).token, await readJson(request, groupJoinInput),
    await resolveOptionalUser(request)));
}
