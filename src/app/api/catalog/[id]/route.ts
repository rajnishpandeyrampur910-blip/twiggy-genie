import { catalogMenu } from "@/lib/catalog";
import { idSchema } from "@/lib/commerce-schemas";
import { respond } from "@/lib/http";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return respond(request, async () => catalogMenu(idSchema.parse((await context.params).id)));
}
