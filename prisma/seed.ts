import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Prisma } from "@prisma/client";
import { hash } from "bcryptjs";
import { config } from "dotenv";
import { z } from "zod";
import { createDatabaseClient } from "../src/lib/database";

config({ path: ".env.local" });
config({ path: ".env" });

const restaurantSchema = z.object({
  id: z.string().regex(/^R\d{3}$/),
  name: z.string().min(1),
  city: z.string().min(1),
  cuisine: z.string().min(1),
  description: z.string(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  rating: z.number().min(0).max(5),
  open_hours: z.string().min(1),
  is_open: z.boolean(),
  price_band: z.number().int().positive(),
});

const dishSchema = z.object({
  id: z.string().regex(/^D\d{4}$/),
  restaurant_id: z.string().regex(/^R\d{3}$/),
  name: z.string().min(1),
  description: z.string().max(1000).optional(),
  veg_type: z.enum(["veg", "egg", "nonveg"]),
  jain_friendly: z.boolean(),
  spice_level: z.number().int().min(0).max(5),
  allergens: z.array(z.string().min(1)),
  price: z.number().int().positive(),
  prep_minutes: z.number().int().positive(),
  rating: z.number().min(0).max(5),
});

function verifyIds(ids: string[], prefix: string, count: number, width: number) {
  const actual = new Set(ids);
  if (actual.size !== count || ids.length !== count) {
    throw new Error(`Expected exactly ${count} unique ${prefix} IDs`);
  }
  for (let i = 1; i <= count; i++) {
    const id = `${prefix}${String(i).padStart(width, "0")}`;
    if (!actual.has(id)) throw new Error(`Missing ID ${id}`);
  }
  return actual;
}

async function readDataset(file: string): Promise<unknown> {
  return JSON.parse(await readFile(resolve(process.cwd(), "data", file), "utf8")) as unknown;
}

async function main() {
  // Validate the complete input before making any database changes.
  const restaurants = z.array(restaurantSchema).parse(await readDataset("restaurants.json"));
  const dishes = z.array(dishSchema).parse(await readDataset("dishes.json"));
  const restaurantIds = verifyIds(restaurants.map((r) => r.id), "R", 120, 3);
  verifyIds(dishes.map((d) => d.id), "D", 3000, 4);
  for (const dish of dishes) {
    if (!restaurantIds.has(dish.restaurant_id)) {
      throw new Error(`Unknown restaurant ${dish.restaurant_id} for ${dish.id}`);
    }
  }

  const db = createDatabaseClient();
  try {
    // Parameterized multi-row upserts reduce round trips to hosted databases.
    // Keep batches below SQLite's conservative parameter limit.
    const batchSize = 50;
    for (let i = 0; i < restaurants.length; i += batchSize) {
      const values = restaurants.slice(i, i + batchSize).map((r) => Prisma.sql`(
        ${r.id}, ${r.name}, ${r.city}, ${r.cuisine}, ${r.description},
        ${r.lat}, ${r.lng}, ${r.rating}, ${r.open_hours}, ${r.is_open}, ${r.price_band}
      )`);
      await db.$executeRaw(Prisma.sql`
        INSERT INTO "Restaurant" ("id", "name", "city", "cuisine", "description", "lat", "lng", "rating", "openHours", "isOpen", "priceBand")
        VALUES ${Prisma.join(values)}
        ON CONFLICT ("id") DO UPDATE SET
          "name" = excluded."name", "city" = excluded."city", "cuisine" = excluded."cuisine",
          "description" = excluded."description", "lat" = excluded."lat", "lng" = excluded."lng",
          "rating" = excluded."rating", "openHours" = excluded."openHours",
          "isOpen" = excluded."isOpen", "priceBand" = excluded."priceBand"
      `);
    }

    const postgres = /^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL ?? "");
    for (let i = 0; i < dishes.length; i += batchSize) {
      const values = dishes.slice(i, i + batchSize).map((d) => {
        const vegType = postgres ? Prisma.sql`CAST(${d.veg_type} AS "VegType")` : Prisma.sql`${d.veg_type}`;
        return Prisma.sql`(
          ${d.id}, ${d.restaurant_id}, ${d.name}, ${d.description ?? null}, ${vegType}, ${d.jain_friendly},
          ${d.spice_level}, ${JSON.stringify(d.allergens)}, ${d.price}, ${d.prep_minutes}, ${d.rating}
        )`;
      });
      await db.$executeRaw(Prisma.sql`
        INSERT INTO "Dish" ("id", "restaurantId", "name", "description", "vegType", "jainFriendly", "spiceLevel", "allergens", "price", "prepMinutes", "rating")
        VALUES ${Prisma.join(values)}
        ON CONFLICT ("id") DO UPDATE SET
          "restaurantId" = excluded."restaurantId", "name" = excluded."name",
          "description" = COALESCE(excluded."description", "Dish"."description"), "vegType" = excluded."vegType",
          "jainFriendly" = excluded."jainFriendly", "spiceLevel" = excluded."spiceLevel",
          "allergens" = excluded."allergens", "price" = excluded."price",
          "prepMinutes" = excluded."prepMinutes", "rating" = excluded."rating"
      `);
    }

    const seedDemo = process.env.ENABLE_DEMO_ACCOUNT === "true" ||
      (process.env.ENABLE_DEMO_ACCOUNT !== "false" && /^file:/i.test(process.env.DATABASE_URL ?? ""));
    if (seedDemo) {
      // Keep the existing demo account's credentials and token on repeated runs.
      await db.user.upsert({
        where: { email: "demo@twiggy.in" },
        update: {},
        create: {
          email: "demo@twiggy.in",
          passwordHash: await hash("Demo@1234", 12),
          name: "Demo User",
          address: "Bengaluru",
          city: "Bengaluru",
          lat: 12.9716,
          lng: 77.5946,
          diet: "veg",
          allergens: JSON.stringify(["peanuts"]),
          defaultBudget: 500,
          mcpToken: randomBytes(32).toString("hex"),
        },
      });
    }

    const restaurantCount = await db.restaurant.count({ where: { id: { in: [...restaurantIds] } } });
    let dishCount = 0;
    for (let i = 0; i < dishes.length; i += batchSize) {
      dishCount += await db.dish.count({
        where: { id: { in: dishes.slice(i, i + batchSize).map((d) => d.id) } },
      });
    }
    if (restaurantCount !== 120 || dishCount !== 3000) {
      throw new Error(`Seed verification failed: ${restaurantCount} restaurants, ${dishCount} dishes`);
    }
    console.log(`Seed verified: ${restaurantCount} restaurants, ${dishCount} dishes${seedDemo ? ", demo user" : ""}.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Seeding failed:", error);
  process.exitCode = 1;
});
