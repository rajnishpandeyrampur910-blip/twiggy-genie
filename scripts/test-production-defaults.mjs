import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const base = process.env.TEST_BASE_URL;
assert(base && new URL(base).hostname === "127.0.0.1", "Use the isolated local test runner.");
assert(/^file:\.\/competition-[0-9a-f-]{36}\.db$/i.test(process.env.DATABASE_URL ?? ""), "Use the isolated database.");
const db = new PrismaClient();

try {
  const post = (path, body) => fetch(base + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const evaluation = await post("/api/eval/token", { diet: "veg", allergens: [], city: "Bengaluru", budget: 500 });
  assert.equal(evaluation.status, 404);
  const login = await post("/api/auth/login", { email: "demo@twiggy.in", password: "Demo@1234" });
  assert.equal(login.status, 401);
  const demo = await db.user.findUnique({ where: { email: "demo@twiggy.in" } });
  assert(demo, "The isolated seed should contain the demo account.");
  const session = await fetch(base + "/api/auth/me", { headers: { Authorization: "Bearer " + demo.mcpToken } });
  assert.equal(session.status, 401);
  const page = await (await fetch(base)).text();
  assert(!page.includes("Demo login"), "The production header should hide demo login.");
  console.log("Production defaults block evaluation and demo access.");
} finally {
  await db.$disconnect();
}
