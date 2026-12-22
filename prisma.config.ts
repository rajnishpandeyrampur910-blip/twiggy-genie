import { config } from "dotenv";
import { closeSync, openSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "prisma/config";

config({ path: ".env.local" });
config({ path: ".env" });

const databaseUrl = process.env.DATABASE_URL ?? "";
const postgres = /^postgres(?:ql)?:\/\//i.test(databaseUrl);
const turso = /^libsql:\/\//i.test(databaseUrl);
if (postgres) process.env.DIRECT_URL ??= databaseUrl;
// Prisma's schema engine targets a local SQLite file for Turso. The runtime
// and seed use DATABASE_URL through the libSQL adapter.
if (turso) process.env.TURSO_CLI_DATABASE_URL ??= "file:./dev.db";

// Prisma's Windows schema engine can fail to create a missing SQLite file.
// Opening in append mode creates the default file without changing existing data.
if (
  process.platform === "win32" &&
  process.argv.includes("db") &&
  process.argv.includes("push") &&
  process.env.DATABASE_URL === "file:./dev.db"
) {
  closeSync(openSync(resolve("prisma/dev.db"), "a"));
}

const common = {
  schema: postgres ? "prisma/schema.postgresql.prisma" : turso ? "prisma/schema.turso.prisma" : "prisma/schema.prisma",
  migrations: { seed: "tsx prisma/seed.ts" },
};

export default defineConfig(common);
