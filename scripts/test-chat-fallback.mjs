import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaClient } from "@prisma/client";

try { process.loadEnvFile(".env.local"); } catch { /* Environment may be supplied externally. */ }
assert(/^file:/i.test(process.env.DATABASE_URL ?? ""), "Run fallback tests against a local SQLite database.");
const db = new PrismaClient();
const tokens = [];
const stubKey = "AQ.test-fallback-key";

async function freePort() {
  const socket = createServer();
  return new Promise((resolvePort, reject) => {
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", () => {
      const port = socket.address().port;
      socket.close(() => resolvePort(port));
    });
  });
}

try {
  for (const key of ["", stubKey]) {
    const port = await freePort();
    const base = `http://127.0.0.1:${port}`;
    const preload = pathToFileURL(resolve("scripts/fixtures/gemini-failure.mjs")).href;
    const server = spawn(process.execPath, ["--import", preload, "node_modules/next/dist/bin/next",
      "start", "--hostname", "127.0.0.1", "--port", String(port)], {
      windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, GEMINI_API_KEY: key, JWT_SECRET: randomBytes(32).toString("hex"), ENABLE_EVAL_API: "true" },
    });
    let logs = "";
    server.stdout.on("data", (chunk) => { logs += chunk; });
    server.stderr.on("data", (chunk) => { logs += chunk; });
    try {
      let ready = false;
      for (let i = 0; i < 100 && server.exitCode === null; i++) {
        try {
          if ((await fetch(base + "/api/catalog", { signal: AbortSignal.timeout(1000) })).ok) { ready = true; break; }
        } catch { /* Wait for startup. */ }
        await delay(300);
      }
      assert(ready, "Build and seed the local app before running the fallback test.");
      async function request(path, method, body, token) {
        return fetch(base + path, {
          method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30000),
        });
      }
      const created = await request("/api/eval/token", "POST", {
        diet: "veg", allergens: ["peanut"], city: "Bengaluru", budget: 1000,
      });
      assert.equal(created.status, 200);
      const { token } = await created.json();
      tokens.push(token);
      async function chat(text) {
        const response = await request("/api/chat", "POST", { messages: [{ role: "user", text }] }, token);
        assert.equal(response.status, 200);
        const events = (await response.text()).trim().split("\n").map((line) => JSON.parse(line));
        assert(!events.some((event) => event.type === "error" || event.type === "order_placed"));
        return events;
      }
      const choices = await chat("Find vegetarian dishes under 500");
      const card = choices.find((event) => event.type === "recommendation_card")?.recommendation;
      assert(card?.dishId && card.restaurantId && card.canAdd);
      assert(card.price <= 500);
      const added = await request("/api/cart", "POST", { dishId: card.dishId, quantity: 1 }, token);
      assert.equal(added.status, 200);
      assert((await chat("Preview my order")).some((event) => event.type === "preview_card"));
      assert.equal((await request("/api/cart", "DELETE", undefined, token)).status, 200);
      const order = await chat(`Order ${card.name}`);
      assert(order.some((event) => event.type === "preview_card"), "Explicit order should produce a confirmation card.");
      if (key) {
        assert(/status:\s*401/.test(logs) && logs.includes("responseBody"), "Provider failure details were not logged.");
        assert(!logs.includes(stubKey), "Provider key leaked into logs.");
      }
    } finally {
      if (server.exitCode === null) {
        const stopped = new Promise((resolveExit) => server.once("exit", resolveExit));
        server.kill();
        await stopped;
      }
    }
  }
  console.log("Chat fallback passed without a key and with a simulated AQ-key rejection.");
} finally {
  for (const token of tokens) {
    const user = await db.user.findUnique({ where: { mcpToken: token }, select: { id: true, email: true } });
    if (user && /^eval-[0-9a-f-]+@twiggy\.invalid$/.test(user.email)) {
      await db.user.delete({ where: { id: user.id } });
    }
  }
  await db.$disconnect();
}
