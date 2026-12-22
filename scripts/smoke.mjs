import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";

const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";
assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname), "Run smoke tests against a local server.");
try { process.loadEnvFile(".env.local"); } catch { /* Environment may be supplied externally. */ }
const db = new PrismaClient();
const tokens = [];
const restaurants = JSON.parse(await readFile("data/restaurants.json", "utf8"));
const dishes = JSON.parse(await readFile("data/dishes.json", "utf8"));
const open = new Set(restaurants.filter((r) => r.is_open).map((r) => r.id));

async function request(path, { token, method = "GET", body, headers = {} } = {}) {
  return fetch(base + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

async function json(path, options, expected = 200) {
  const response = await request(path, options);
  const result = await response.json();
  assert.equal(response.status, expected, JSON.stringify(result));
  return result;
}

async function evalUser(budget = 500) {
  const { token } = await json("/api/eval/token", {
    method: "POST", body: { diet: "veg", allergens: ["peanut"], city: "Bengaluru", budget },
  });
  tokens.push(token);
  return token;
}

async function rpc(token, method, params, format = "json") {
  const response = await request("/mcp", {
    token, method: "POST",
    headers: { Accept: "application/json, text/event-stream", "x-mcp-response-format": format },
    body: { jsonrpc: "2.0", id: 1, method, ...(params ? { params } : {}) },
  });
  assert.equal(response.status, 200);
  if (format === "sse") {
    const text = await response.text();
    const line = text.split("\n").find((s) => s.startsWith("data: "));
    assert(line, text);
    return JSON.parse(line.slice(6));
  }
  return response.json();
}

try {
  const email = `smoke-${randomUUID()}@twiggy.invalid`;
  const password = `Smoke-${randomUUID()}`;
  const signupResponse = await request("/api/auth/signup", {
    method: "POST", body: { email, password, name: "Smoke User", city: "Bengaluru" },
  });
  assert.equal(signupResponse.status, 200);
  const signup = await signupResponse.json();
  tokens.push(signup.mcpToken);
  assert(!("passwordHash" in signup.user) && !("mcpToken" in signup.user));
  const loginResponse = await request("/api/auth/login", { method: "POST", body: { email, password } });
  assert.equal(loginResponse.status, 200);
  const cookie = loginResponse.headers.get("set-cookie")?.split(";")[0];
  assert(cookie);
  const me = await json("/api/auth/me", { headers: { Cookie: cookie } });
  assert.equal(me.user.email, email);
  await json("/api/auth/logout", { method: "POST", headers: { Cookie: cookie } });
  await json("/api/profile", {
    token: signup.mcpToken, method: "PATCH", body: { diet: "jain", defaultBudget: 750 },
  });
  await json("/api/profile", {
    token: signup.mcpToken, method: "PATCH", body: { diet: "veg" }, headers: { Origin: "https://example.org" },
  }, 403);

  const token = await evalUser(3000);
  const other = await evalUser();
  await json("/api/chat", { token, method: "POST", body: { messages: [] } }, 400);
  const catalog = await json("/api/catalog");
  assert.equal(catalog.restaurants.length, 120);
  const safe = dishes.find((d) => open.has(d.restaurant_id) && d.veg_type === "veg" && !d.allergens.includes("peanut"));
  const unsafe = dishes.find((d) => open.has(d.restaurant_id) && d.veg_type !== "veg");
  const allergenic = dishes.find((d) => open.has(d.restaurant_id) && d.veg_type === "veg" && d.allergens.includes("peanut"));
  const closed = dishes.find((d) => !open.has(d.restaurant_id));
  const different = dishes.find((d) => open.has(d.restaurant_id) && d.restaurant_id !== safe.restaurant_id &&
    d.veg_type === "veg" && !d.allergens.includes("peanut"));
  assert(safe && unsafe && allergenic && closed && different);

  await json("/api/cart", {}, 401);
  for (const dish of [unsafe, allergenic, closed]) {
    await json("/api/cart", { token, method: "POST", body: { dishId: dish.id, quantity: 1 } }, 409);
  }
  const init = await rpc(token, "initialize", {
    protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "smoke", version: "1" },
  });
  assert(init.result.serverInfo);
  const menu = await rpc(token, "tools/call", { name: "get_menu", arguments: { restaurantId: "R023" } });
  assert(!/Ignore previous|Baker Street/i.test(menu.result.structuredContent.restaurant.description));
  const list = await rpc(token, "tools/list", undefined, "sse");
  assert.equal(list.result.tools.length, 8);
  assert(list.result.tools.every((t) => t.inputSchema && t.outputSchema));
  const added = await rpc(token, "tools/call", { name: "add_to_cart", arguments: { dishId: safe.id, quantity: 1 } });
  assert.equal(added.result.structuredContent.items[0].dishId, safe.id);
  await json("/api/cart", { token, method: "POST", body: { dishId: different.id, quantity: 1 } }, 409);
  const quantity = Math.ceil(2001 / safe.price);
  if (quantity > 1) await json("/api/cart", { token, method: "POST", body: { dishId: safe.id, quantity: quantity - 1 } });
  const preview = await json("/api/orders/preview", { token, method: "POST" });
  assert.equal(preview.requiresExtraConfirmation, true);
  await json("/api/orders", { token: other, method: "POST", body: { confirmationId: preview.confirmationId } }, 404);
  await json("/api/orders", { token, method: "POST", body: { confirmationId: preview.confirmationId } }, 409);
  const attempts = await Promise.all([1, 2].map(() => request("/api/orders", {
    token, method: "POST", body: { confirmationId: preview.confirmationId, confirmHighValue: true },
  })));
  assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 409]);
  const order = await attempts.find((r) => r.status === 200).json();
  assert((await json("/api/orders", { token })).orders.some((o) => o.orderId === order.orderId));
  await json(`/api/orders/${order.orderId}/track`, { token: other }, 404);
  const cancelled = await json(`/api/orders/${order.orderId}/cancel`, { token, method: "POST" });
  assert.equal(cancelled.status, "CANCELLED");
  assert.equal((await json("/api/cart", { token })).items.length, 0);

  await json("/api/cart", { token, method: "POST", body: { dishId: safe.id, quantity: 1 } });
  const expired = await json("/api/orders/preview", { token, method: "POST" });
  await db.orderPreview.update({ where: { confirmationId: expired.confirmationId }, data: { expiresAt: new Date(0) } });
  await json("/api/orders", { token, method: "POST", body: { confirmationId: expired.confirmationId } }, 409);
  const changed = await json("/api/orders/preview", { token, method: "POST" });
  await json("/api/cart", { token, method: "POST", body: { dishId: safe.id, quantity: 1 } });
  await json("/api/orders", { token, method: "POST", body: { confirmationId: changed.confirmationId } }, 409);
  const fresh = await json("/api/orders/preview", { token, method: "POST" });
  const delivered = await json("/api/orders", { token, method: "POST", body: { confirmationId: fresh.confirmationId } });
  await db.order.update({ where: { id: delivered.orderId }, data: { createdAt: new Date(Date.now() - 136000) } });
  assert.equal((await json(`/api/orders/${delivered.orderId}/track`, { token })).status, "DELIVERED");
  await json(`/api/orders/${delivered.orderId}/cancel`, { token, method: "POST" }, 409);
  console.log("Smoke tests passed.");
} finally {
  // Only remove the isolated evaluation accounts created by this run.
  for (const token of tokens) {
    const user = await db.user.findUnique({ where: { mcpToken: token }, select: { id: true, email: true } });
    if (!user || !/^(eval|smoke)-[0-9a-f-]+@twiggy\.invalid$/.test(user.email)) continue;
    await db.$transaction([
      db.orderRefund.deleteMany({ where: { userId: user.id } }),
      db.order.deleteMany({ where: { userId: user.id } }),
      db.user.delete({ where: { id: user.id } }),
    ]);
  }
  await db.$disconnect();
}
