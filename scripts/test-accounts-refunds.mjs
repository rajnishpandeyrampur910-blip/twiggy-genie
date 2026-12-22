import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const base = process.env.TEST_BASE_URL ?? "";
assert(["127.0.0.1", "localhost", "[::1]"].includes(new URL(base).hostname), "Use a local test server.");
assert(/^file:\.\/competition-[0-9a-f-]{36}\.db$/i.test(process.env.DATABASE_URL ?? ""),
  "Account tests require the isolated competition database.");
const db = new PrismaClient();
let checks = 0;
async function request(path, { method = "GET", body, cookie, status = 200 } = {}) {
  const response = await fetch(base + path, { method, headers: {
    ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}),
  }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = await response.json();
  assert.equal(response.status, status, path + " " + JSON.stringify(data));
  return { data, cookie: response.headers.getSetCookie()[0]?.split(";")[0] };
}
const post = (path, body, cookie, status = 200) => request(path, { method: "POST", body, cookie, status });
async function check(name, fn) { await fn(); checks++; console.log("PASS", name); }
const phone = "9" + randomInt(100000000, 999999999);
let cookie, otherCookie;
try {
  await check("Phone OTP rejects invalid and replayed codes; new users complete their profile", async () => {
    await post("/api/auth/phone/send", { phone: "123" }, undefined, 400);
    const { data: challenge } = await post("/api/auth/phone/send", { phone });
    assert.equal(challenge.demoCode, "1234");
    await post("/api/auth/phone/verify", { challenge: challenge.challenge, code: "9999" }, undefined, 400);
    const result = await post("/api/auth/phone/verify", { challenge: challenge.challenge, code: "1234" });
    cookie = result.cookie; assert(cookie); assert.equal(result.data.user.profileComplete, false);
    await post("/api/auth/phone/verify", { challenge: challenge.challenge, code: "1234" }, undefined, 400);
    const setup = await post("/api/profile/setup", { name: "Test Guest", street: "12 Test Street", area: "Indiranagar", city: "Bengaluru" }, cookie);
    assert.equal(setup.data.user.profileComplete, true);
    const { data: addresses } = await request("/api/profile/addresses", { cookie });
    assert.equal(addresses.addresses[0].street, "12 Test Street"); assert(addresses.addresses[0].isDefault);
    await request("/api/profile", { method: "PATCH", cookie, body: { defaultBudget: 10000 } });
  });
  await check("Email accounts and address ownership remain isolated", async () => {
    const result = await post("/api/auth/signup", { email: `test-${randomUUID()}@example.com`, password: "TestPassword123", name: "Other User" });
    otherCookie = result.cookie; assert(otherCookie);
    const { data: addresses } = await request("/api/profile/addresses", { cookie });
    await request("/api/profile/addresses", { method: "DELETE", cookie: otherCookie, body: { id: addresses.addresses[0].id }, status: 404 });
    await post("/api/auth/phone/send", { phone, link: true }, otherCookie, 429);
  });
  await check("Phone linking requires the signed-in account and a fresh challenge", async () => {
    const linkedPhone = "9" + randomInt(100000000, 999999999);
    const { data: challenge } = await post("/api/auth/phone/send", { phone: linkedPhone, link: true }, otherCookie);
    await post("/api/auth/phone/verify", { challenge: challenge.challenge, code: "1234" }, undefined, 400);
    const result = await post("/api/auth/phone/verify", { challenge: challenge.challenge, code: "1234", link: true }, otherCookie);
    assert.equal(result.data.user.phone, linkedPhone);
  });
  await check("Saved addresses can be added, made default and removed", async () => {
    const { data: before } = await request("/api/profile/addresses", { cookie });
    const { data: added } = await post("/api/profile/addresses", { street: "34 Test Road", area: "Koramangala", city: "Bengaluru" }, cookie);
    const { data: updated } = await request("/api/profile/addresses", { method: "PATCH", cookie,
      body: { id: added.address.id, street: "34 Test Road", area: "Koramangala", city: "Bengaluru", isDefault: true } });
    assert(updated.user.address.includes("Koramangala"));
    await request("/api/profile/addresses", { method: "DELETE", cookie, body: { id: before.addresses[0].id } });
    await request("/api/profile/addresses", { method: "DELETE", cookie, body: { id: added.address.id }, status: 409 });
  });
  const dishes = await db.dish.findMany({ where: { vegType: "veg", price: { lte: 250 }, restaurant: { city: "Bengaluru", isOpen: true } },
    orderBy: { id: "asc" } });
  const first = dishes.find((d) => dishes.some((other) => other.restaurantId === d.restaurantId && other.id !== d.id));
  const second = dishes.find((d) => d.restaurantId === first?.restaurantId && d.id !== first?.id);
  assert(first && second);
  await check("Wishlist entries are scoped to the account", async () => {
    await post("/api/profile/wishlist", { dishId: first.id }, cookie);
    assert((await request("/api/profile/wishlist", { cookie })).data.items.some((d) => d.dishId === first.id));
    assert.equal((await request("/api/profile/wishlist", { cookie: otherCookie })).data.items.length, 0);
    await request("/api/profile/wishlist", { method: "DELETE", cookie, body: { dishId: first.id } });
  });
  async function place() {
    await post("/api/cart", { dishId: first.id, quantity: 1 }, cookie);
    await post("/api/cart", { dishId: second.id, quantity: 1 }, cookie);
    const { data: preview } = await post("/api/orders/preview", undefined, cookie);
    const { data: order } = await post("/api/orders", { confirmationId: preview.confirmationId }, cookie);
    return order;
  }
  async function age(order, status, seconds) {
    await db.order.update({ where: { id: order.orderId }, data: { status, createdAt: new Date(Date.now() - seconds * 1000) } });
  }
  await check("Early cancellation credits a full refund once and protects ownership", async () => {
    const order = await place();
    await request(`/api/orders/${order.orderId}/cancellation`, { cookie: otherCookie, status: 404 });
    const { data: quote } = await request(`/api/orders/${order.orderId}/cancellation`, { cookie });
    assert(quote.allowed); assert.equal(quote.refundPaise, order.totalAmount * 100); assert.equal(quote.feePaise, 0);
    await post(`/api/orders/${order.orderId}/cancel`, undefined, cookie);
    await post(`/api/orders/${order.orderId}/cancel`, undefined, cookie);
    const { data: ledger } = await request("/api/profile/refunds", { cookie });
    assert.equal(ledger.refunds.filter((r) => r.orderId === order.orderId).length, 1);
    assert.equal(ledger.balancePaise, order.totalAmount * 100);
  });
  await check("Accepted orders require the exact 50% refund confirmation", async () => {
    const order = await place(); await age(order, "ACCEPTED", 65);
    const { data: quote } = await request(`/api/orders/${order.orderId}/cancellation`, { cookie });
    assert.equal(quote.refundPaise, order.totalAmount * 50); assert.equal(quote.feePaise, order.totalAmount * 50);
    await post(`/api/orders/${order.orderId}/cancel`, undefined, cookie, 409);
    await post(`/api/orders/${order.orderId}/cancel`, { confirmedRefundPaise: quote.refundPaise }, cookie);
  });
  await check("On-the-way orders reject cancellation and accept support requests", async () => {
    const order = await place(); await age(order, "OUT_FOR_DELIVERY", 110);
    const { data: quote } = await request(`/api/orders/${order.orderId}/cancellation`, { cookie });
    assert(!quote.allowed); await post(`/api/orders/${order.orderId}/cancel`, undefined, cookie, 409);
    await post("/api/support", { orderId: order.orderId, category: "Missing or damaged items", message: "Please help with my delivery." }, cookie);
    await post(`/api/orders/${order.orderId}/issues`, { reason: "Missing dish" }, cookie, 409);
  });
  await check("Delivered issues credit full item amounts and reject duplicate or overlapping refunds", async () => {
    const order = await place(); await age(order, "DELIVERED", 140);
    await post(`/api/orders/${order.orderId}/cancel`, undefined, cookie, 409);
    await post(`/api/orders/${order.orderId}/issues`, { reason: "Missing dish" }, otherCookie, 404);
    const { data: refund } = await post(`/api/orders/${order.orderId}/issues`, { reason: "Missing dish", dishId: first.id }, cookie);
    assert.equal(refund.amountPaise, first.price * 100); assert.equal(refund.destination, "GENIE_CASH");
    await post(`/api/orders/${order.orderId}/issues`, { reason: "Missing dish", dishId: first.id }, cookie, 409);
    await post(`/api/orders/${order.orderId}/issues`, { reason: "Wrong item" }, cookie, 409);
    await post(`/api/orders/${order.orderId}/issues`, { reason: "Quality/Spill issue", dishId: second.id }, cookie);
    const { data: ledger } = await request("/api/profile/refunds", { cookie });
    assert.equal(ledger.refunds.filter((r) => r.orderId === order.orderId).reduce((s, r) => s + r.amountPaise, 0), order.totalAmount * 100);
  });
  await check("Chat explains policy and requests cancellation confirmation", async () => {
    const chat = async (text) => {
      const response = await fetch(base + "/api/chat", { method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", text }] }) });
      assert(response.ok); return (await response.text()).trim().split("\n").map(JSON.parse);
    };
    assert((await chat("What is the cancellation and refund policy?")).some((e) => e.type === "text_delta" && e.text.includes("50%")));
    const order = await place();
    const events = await chat("Cancel order " + order.orderId);
    assert(events.some((e) => e.type === "cancel_card" && e.quote.allowed));
    const { data: tracked } = await request(`/api/orders/${order.orderId}/track`, { cookie });
    assert.equal(tracked.status, "PLACED");
  });
  console.log(`PASS ${checks} account and refund checks.`);
} finally { await db.$disconnect(); }
