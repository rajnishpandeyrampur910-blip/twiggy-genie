import { catalogViewer, compareDishes, dishCompareQuery } from "@/lib/catalog-dishes";
import { respond } from "@/lib/http";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return respond(request, async () => {
    const query = dishCompareQuery.parse(Object.fromEntries(new URL(request.url).searchParams));
    return compareDishes(query, await catalogViewer(request));
  });
}
