import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readSchema = async (name) => (await readFile(`prisma/${name}`, "utf8")).replace(/\r\n/g, "\n");
const sqlite = await readSchema("schema.prisma");
const postgres = await readSchema("schema.postgresql.prisma");
const turso = await readSchema("schema.turso.prisma");
assert.equal(postgres, sqlite.replace('provider = "sqlite"', 'provider = "postgresql"')
  .replace('  url      = env("DATABASE_URL")', '  url      = env("DATABASE_URL")\n  directUrl = env("DIRECT_URL")'),
  "The PostgreSQL schema must match SQLite except for the provider and direct URL.");
assert.equal(turso, sqlite.replace('env("DATABASE_URL")', 'env("TURSO_CLI_DATABASE_URL")'),
  "The Turso schema must match SQLite except for its CLI URL variable.");
console.log("SQLite, PostgreSQL and Turso schemas match.");
