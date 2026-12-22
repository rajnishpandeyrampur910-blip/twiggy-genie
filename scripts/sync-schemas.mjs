import { readFile, writeFile } from "node:fs/promises";

const sqlite = (await readFile("prisma/schema.prisma", "utf8")).replace(/\r\n/g, "\n");
await writeFile("prisma/schema.postgresql.prisma", sqlite
  .replace('provider = "sqlite"', 'provider = "postgresql"')
  .replace('  url      = env("DATABASE_URL")', '  url      = env("DATABASE_URL")\n  directUrl = env("DIRECT_URL")'));
await writeFile("prisma/schema.turso.prisma", sqlite.replace('env("DATABASE_URL")', 'env("TURSO_CLI_DATABASE_URL")'));
