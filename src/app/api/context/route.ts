import { resolveOptionalUser } from "@/lib/auth";
import { cityCoordinates } from "@/lib/geo";
import { respond } from "@/lib/http";
import { getMealContext } from "@/lib/meal-context";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return respond(request, async () => {
    const user = await resolveOptionalUser(request);
    const city = user?.city ?? "Bengaluru";
    return getMealContext(Object.hasOwn(cityCoordinates, city) ? city : "Bengaluru");
  });
}
