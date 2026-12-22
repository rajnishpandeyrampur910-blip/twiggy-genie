import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";

// Shared by the application and the standalone seed process.
export function createDatabaseClient(): PrismaClient {
  const url = process.env.DATABASE_URL ?? "";
  if (/^libsql:\/\//i.test(url)) {
    const authToken = process.env.TURSO_AUTH_TOKEN;
    if (!authToken) throw new Error("TURSO_AUTH_TOKEN is required for a remote libSQL database.");
    return new PrismaClient({ adapter: new PrismaLibSQL({ url, authToken }) });
  }
  return new PrismaClient();
}
