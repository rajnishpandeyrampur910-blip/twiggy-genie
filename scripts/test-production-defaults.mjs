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
  const login = await post("/api/auth/login", { email: "demo@twiggygenie.app", password: "Demo@1234" });
  assert.equal(login.status, 200);
  const demo = await db.user.findUniqueOrThrow({ where: { email: "demo@twiggygenie.app" } });
  const session = await fetch(base + "/api/auth/me", { headers: { Authorization: "Bearer " + demo.mcpToken } });
  assert.equal(session.status, 200);
  const legacy = await db.user.upsert({ where: { email: "demo@twiggy.in" }, update: {}, create: {
    email: "demo@twiggy.in", passwordHash: demo.passwordHash, name: "Legacy Demo", address: "Bengaluru",
    city: "Bengaluru", lat: 12.9716, lng: 77.5946, diet: "veg",
  } });
  const legacyLogin = await post("/api/auth/login", { email: legacy.email, password: "Demo@1234" });
  assert.equal(legacyLogin.status, 401);
  const legacySession = await fetch(base + "/api/auth/me", { headers: { Authorization: "Bearer " + legacy.mcpToken } });
  assert.equal(legacySession.status, 401);
  console.log("Production defaults allow the public demo and block evaluation and legacy demo access.");
} finally {
  await db.$disconnect();
}
