import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

const port = process.env.TEST_PORT ?? "3124";
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", port], {
  windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, JWT_SECRET: randomBytes(32).toString("hex"), ENABLE_EVAL_API: "true", ENABLE_DEMO_ACCOUNT: "true" },
});
let logs = "";
server.stdout.on("data", (data) => { logs += data; });
server.stderr.on("data", (data) => { logs += data; });
try {
  let ready = false;
  for (let i = 0; i < 100 && server.exitCode === null; i++) {
    try {
      const response = await fetch(base, { signal: AbortSignal.timeout(1000) });
      if (response.ok) { ready = true; break; }
    } catch { /* Wait for the server to start. */ }
    await delay(300);
  }
  if (!ready) throw new Error(`Server did not start. Build the app first.\n${logs}`);
  const test = spawn(process.execPath, ["scripts/smoke.mjs"], {
    windowsHide: true, stdio: "inherit", env: { ...process.env, TEST_BASE_URL: base },
  });
  const code = await new Promise((resolve, reject) => {
    test.once("error", reject);
    test.once("exit", resolve);
  });
  if (code !== 0) {
    console.error(logs);
    process.exitCode = 1;
  }
} finally {
  server.kill();
}
