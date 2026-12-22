import { listCatalog } from "@/lib/catalog";
import { respond } from "@/lib/http";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return respond(request, async () => ({ restaurants: await listCatalog() }));
}
