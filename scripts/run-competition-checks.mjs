import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { access, open, unlink } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve, dirname, delimiter } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// Always use a fresh database. Never run evaluation writes against a configured
// development or production database.
const directory = resolve("prisma");
const productionDefaults = process.argv.includes("--production-defaults");
const database = resolve(directory, `competition-${randomUUID()}.db`);
if (dirname(database) !== directory) throw new Error("Invalid temporary database path.");
const env = { ...process.env, DATABASE_URL: `file:./${database.slice(directory.length + 1)}`,
  AUTH_SECRET: randomBytes(32).toString("hex"), JWT_SECRET: "", GEMINI_API_KEY: "", WEATHER_ENABLED: "false",
  ENABLE_EVAL_API: productionDefaults ? "" : "true", ENABLE_DEMO_ACCOUNT: productionDefaults ? "" : "true",
  AUTH_DEMO_OTP: productionDefaults ? "false" : "true", GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "", GOOGLE_REDIRECT_URI: "",
  NEXT_TELEMETRY_DISABLED: "1" };
const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "PATH";
env[pathKey] = resolve("node_modules/.bin") + delimiter + (env[pathKey] ?? "");
const handle = await open(database, "wx");
await handle.close();

function run(command, args, options = {}) {
  const child = spawn(command, args, { env, windowsHide: true, stdio: "inherit", ...options });
  return new Promise((resolveRun, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => code === 0 ? resolveRun() : reject(new Error(`${command} exited with ${code}`)));
  });
}
function freePort() {
  const socket = createServer();
  return new Promise((resolvePort, reject) => {
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", () => {
      const { port } = socket.address();
      socket.close(() => resolvePort(port));
    });
  });
}
async function npmCli() {
  const nodeDir = dirname(process.execPath);
  const candidates = [process.env.npm_execpath, resolve(nodeDir, "node_modules/npm/bin/npm-cli.js"),
    resolve(nodeDir, "../lib/node_modules/npm/bin/npm-cli.js")].filter(Boolean);
  for (const candidate of candidates) {
    try { await access(candidate); return candidate; } catch { /* Try the next npm location. */ }
  }
  throw new Error("Cannot locate npm. Run this script through npm run test:competition.");
}
let server;
let logs = "";
try {
  await run(process.execPath, ["node_modules/prisma/build/index.js", "db", "push", "--skip-generate"]);
  await run(process.execPath, ["node_modules/prisma/build/index.js", "db", "seed"], {
    env: { ...env, ENABLE_DEMO_ACCOUNT: "true" },
  });
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  env.EVAL_BASE_URL = base;
  env.TEST_BASE_URL = base;
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)],
    { env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  server.stdout.on("data", (chunk) => { logs += chunk; });
  server.stderr.on("data", (chunk) => { logs += chunk; });
  let ready = false;
  for (let i = 0; i < 120 && server.exitCode === null; i++) {
    try {
      if ((await fetch(base + "/api/catalog", { signal: AbortSignal.timeout(1000) })).ok) { ready = true; break; }
    } catch { /* Wait for the production server. */ }
    await delay(250);
  }
  if (!ready) throw new Error("Production server did not start. Run the build first.");
  await run(process.execPath, ["scripts/test-demo-login.mjs"]);
  if (productionDefaults) {
    await run(process.execPath, ["scripts/test-production-defaults.mjs"]);
  } else if (process.argv.includes("--browser-only")) {
    await run(process.execPath, ["scripts/test-browser.mjs"]);
  } else if (process.argv.includes("--accounts-only")) {
    await run(process.execPath, ["scripts/test-accounts-refunds.mjs"]);
  } else if (process.argv.includes("--fallback-only")) {
    await run(process.execPath, ["scripts/test-chat-fallback.mjs"]);
  } else if (process.argv.includes("--benchmark-only")) {
    await run(process.execPath, [await npmCli(), "run", "benchmark", "--", ...(process.argv.includes("--write-report") ? ["--write-report"] : [])]);
  } else {
    const npm = await npmCli();
    await run(process.execPath, [npm, "run", "eval"]);
    await run(process.execPath, [npm, "run", "test:catalog"]);
    await run(process.execPath, ["scripts/test-competition.mjs"]);
    await run(process.execPath, ["scripts/test-accounts-refunds.mjs"]);
    await run(process.execPath, [npm, "run", "test:dictation"]);
    await run(process.execPath, [npm, "run", "test:context"]);
    await run(process.execPath, ["scripts/test-chat-fallback.mjs"]);
    if (process.argv.includes("--browser")) await run(process.execPath, ["scripts/test-browser.mjs"]);
    if (process.argv.includes("--write-report")) {
      await run(process.execPath, [npm, "run", "benchmark", "--", "--write-report"]);
    }
  }
} catch (error) {
  console.error(error);
  if (logs) console.error(logs.slice(-12000));
  process.exitCode = 1;
} finally {
  if (server && server.exitCode === null) {
    const exited = new Promise((done) => server.once("exit", done));
    server.kill();
    await exited;
  }
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    await unlink(database + suffix).catch((error) => { if (error.code !== "ENOENT") throw error; });
  }
}
