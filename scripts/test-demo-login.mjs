import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const base = process.env.TEST_BASE_URL;
assert(base && new URL(base).hostname === "127.0.0.1", "Use the isolated local test runner.");
assert(/^file:\.\/competition-[0-9a-f-]{36}\.db$/i.test(process.env.DATABASE_URL ?? ""), "Use the isolated database.");
const db = new PrismaClient();
const email = "demo@twiggygenie.app";
const password = "Demo@1234";
const post = (path, body, cookie) => fetch(base + path, {
  method: "POST", headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
  body: JSON.stringify(body),
});

try {
  // Only the isolated competition database is modified. Exercise first login without a seed.
  await db.user.deleteMany({ where: { email } });
  const login = await post("/api/auth/login", { email, password });
  assert.equal(login.status, 200, "First demo login should create the profile.");
  const cookie = login.headers.getSetCookie()[0]?.split(";")[0];
  assert(cookie, "Login must set a session cookie.");
  const { user } = await login.json();
  assert.equal(user.email, email);
  assert.equal(user.diet, "veg");
  assert.deepEqual(user.allergens, ["peanuts"]);
  const session = await fetch(base + "/api/auth/session", { headers: { Cookie: cookie } });
  assert.equal((await session.json()).user.id, user.id);
  const repeat = await post("/api/auth/login", { email, password });
  assert.equal((await repeat.json()).user.id, user.id, "Repeated login must reuse the profile.");
  assert.equal((await post("/api/auth/login", { email, password: "incorrect" })).status, 401);
  assert.equal((await post("/api/auth/signup", { email, password, name: "Other" })).status, 409);
  assert.equal((await post("/api/auth/phone/send", { phone: "9876543210", link: true }, cookie)).status, 403);
  console.log("Demo login, profile creation and session checks passed.");
} finally {
  await db.$disconnect();
}
