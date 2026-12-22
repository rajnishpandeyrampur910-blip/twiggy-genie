// Opt-in integration test. This sends a synthetic prompt to Gemini and uses API quota.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaClient } from "@prisma/client";

try { process.loadEnvFile(".env.local"); } catch { /* Environment may be supplied externally. */ }
assert(process.env.GEMINI_API_KEY?.trim(), "Set GEMINI_API_KEY before running this test.");
const port = await new Promise((resolve, reject) => {
  const socket = createServer();
  socket.once("error", reject);
  socket.listen(0, "127.0.0.1", () => {
    const address = socket.address();
    const port = address.port;
    socket.close(() => resolve(port));
  });
});
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  windowsHide: true, stdio: "ignore", env: { ...process.env, JWT_SECRET: randomBytes(32).toString("hex"), ENABLE_EVAL_API: "true" },
});
const db = new PrismaClient();
let token;
try {
  let ready = false;
  for (let i = 0; i < 100 && server.exitCode === null; i++) {
    try { if ((await fetch(base, { signal: AbortSignal.timeout(1000) })).ok) { ready = true; break; } } catch {}
    await delay(300);
  }
  assert(ready, "Local production server did not start. Run npm run build first.");
  const evalResponse = await fetch(`${base}/api/eval/token`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ diet: "veg", allergens: [], city: "Bengaluru", budget: 500 }),
  });
  assert.equal(evalResponse.status, 200);
  ({ token } = await evalResponse.json());
  const response = await fetch(`${base}/api/chat`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ messages: [{ role: "user", text: "Find an open South Indian restaurant in my city." }] }),
    signal: AbortSignal.timeout(120000),
  });
  assert.equal(response.status, 200);
  const events = (await response.text()).trim().split("\n").map((line) => JSON.parse(line));
  const error = events.find((e) => e.type === "error");
  assert(!error, error?.message);
  assert(events.some((e) => e.type === "tool_result" && e.ok), "No successful tool result received.");
  assert(events.some((e) => e.type === "text_delta"), "No response text received.");
  console.log("Gemini streaming and tool calling passed.");
} finally {
  if (token) {
    const user = await db.user.findUnique({ where: { mcpToken: token }, select: { id: true, email: true } });
    if (user && /^eval-[0-9a-f-]+@twiggy\.invalid$/.test(user.email)) {
      await db.user.delete({ where: { id: user.id } });
    }
  }
  await db.$disconnect();
  server.kill();
}
