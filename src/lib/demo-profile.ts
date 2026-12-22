import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { Prisma, type PrismaClient } from "@prisma/client";
import { DEMO_EMAIL, DEMO_PASSWORD } from "./demo-account";

// Preserve an existing profile and its token when seeding or signing in again.
export async function ensureDemoProfile(db: PrismaClient) {
  const existing = await db.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) return existing;
  const passwordHash = await hash(DEMO_PASSWORD, 12);
  try {
    return await db.user.upsert({
      where: { email: DEMO_EMAIL }, update: {},
      create: {
        email: DEMO_EMAIL, passwordHash, name: "Demo User", address: "Bengaluru",
        city: "Bengaluru", lat: 12.9716, lng: 77.5946, diet: "veg",
        allergens: JSON.stringify(["peanuts"]), defaultBudget: 500, mcpToken: randomBytes(32).toString("hex"),
      },
    });
  } catch (error) {
    // Concurrent first logins can race on providers that do not use a native upsert.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const created = await db.user.findUnique({ where: { email: DEMO_EMAIL } });
      if (created) return created;
    }
    throw error;
  }
}
