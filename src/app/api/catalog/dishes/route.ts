import { browseDishes, catalogViewer, dishBrowseQuery } from "@/lib/catalog-dishes";
import { respond } from "@/lib/http";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return respond(request, async () => {
    const query = dishBrowseQuery.parse(Object.fromEntries(new URL(request.url).searchParams));
    return browseDishes(query, await catalogViewer(request));
  });
}
