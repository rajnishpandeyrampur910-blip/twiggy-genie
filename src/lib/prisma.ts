import "server-only";
import type { PrismaClient } from "@prisma/client";
import { createDatabaseClient } from "./database";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createDatabaseClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
