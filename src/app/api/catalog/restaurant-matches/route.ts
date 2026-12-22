import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { respond } from "@/lib/http";

const filterSchema = z.object({
  type: z.enum(["veg", "egg", "nonveg"]).optional(),
  q: z.string().trim().min(1).max(100).optional(),
});

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return respond(request, async () => {
    const { type, q } = filterSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    // PostgreSQL needs an explicit case-insensitive mode for the same search as SQLite.
    const contains = q ? {
      contains: q,
      ...(/^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL ?? "") ? { mode: "insensitive" as const } : {}),
    } : undefined;
    const restaurants = await prisma.restaurant.findMany({
      where: {
        ...(type ? { dishes: { some: { vegType: type } } } : {}),
        ...(contains ? { OR: [
          { name: contains }, { cuisine: contains }, { city: contains },
          { dishes: { some: { name: contains, ...(type ? { vegType: type } : {}) } } },
        ] } : {}),
      },
      select: { id: true },
    });
    return { ids: restaurants.map((restaurant) => restaurant.id) };
  });
}
