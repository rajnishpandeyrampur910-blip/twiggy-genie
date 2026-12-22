import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const base = process.env.TEST_BASE_URL;
assert(base && ["127.0.0.1", "localhost"].includes(new URL(base).hostname), "Use a local test server.");
const candidates = [process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean);
let executable;
for (const candidate of candidates) {
  try { await access(candidate); executable = candidate; break; } catch { /* Try the next browser. */ }
}
assert(executable, "Set CHROME_PATH to a Chrome or Edge executable.");
const profile = await mkdtemp(join(tmpdir(), "twiggy-ui-"));
const browser = spawn(executable, ["--headless=new", "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1",
  "--user-data-dir=" + profile, "--no-first-run", "--no-default-browser-check",
  "--disable-background-networking", "--disable-extensions", "--disable-sync",
  "--disable-breakpad", "--disable-crash-reporter", "--disable-crashpad-for-testing",
  "--disable-gpu", "--no-proxy-server", "about:blank"],
  { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
let stderr = "";
browser.stderr.on("data", (chunk) => { stderr += chunk; });
let socket;
try {
  let endpoint;
  for (let i = 0; i < 150 && browser.exitCode === null; i++) {
    endpoint = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1];
    if (!endpoint) {
      const portFile = await readFile(join(profile, "DevToolsActivePort"), "utf8").catch(() => "");
      const [port, path] = portFile.split(/\r?\n/);
      if (/^\d+$/.test(port) && path?.startsWith("/")) endpoint = `ws://127.0.0.1:${port}${path}`;
    }
    if (endpoint) break;
    await delay(200);
  }
  assert(endpoint, "Browser did not start. Exit code: " + browser.exitCode + ". " + stderr.slice(-2000));
  const port = new URL(endpoint).port;
  const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
  const page = targets.find((t) => t.type === "page");
  assert(page, "No browser page target.");
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let nextId = 0;
  const pending = new Map(), errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const waiter = pending.get(message.id);
      if (!waiter) return;
      pending.delete(message.id);
      clearTimeout(waiter.timer);
      if (message.error) waiter.reject(new Error(JSON.stringify(message.error)));
      else waiter.resolve(message.result);
    } else if (message.method === "Runtime.exceptionThrown") {
      errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    } else if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      errors.push(message.params.args.map((a) => a.value ?? a.description).join(" "));
    } else if (message.method === "Network.responseReceived" && message.params.response.status >= 400) {
      errors.push(message.params.response.status + " " + message.params.response.url);
    }
  };
  socket.onclose = () => {
    for (const waiter of pending.values()) { clearTimeout(waiter.timer); waiter.reject(new Error("Browser connection closed.")); }
    pending.clear();
  };
  function cdp(method, params = {}) {
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error("Browser command timed out: " + method));
      }, method === "Page.navigate" ? 45000 : 10000);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  async function until(expression, label) {
    for (let i = 0; i < 150; i++) {
      if (await evaluate(`Boolean(${expression})`)) return true;
      await delay(200);
    }
    throw new Error("Timed out waiting for " + label);
  }
  const findButton = (text, selector = "button") =>
    `[...document.querySelectorAll(${JSON.stringify(selector)})].find(b => b.textContent.trim().includes(${JSON.stringify(text)}) && !b.disabled)`;
  async function click(expression, label) {
    await until(expression, label);
    await evaluate(`(${expression}).scrollIntoView({block:"center",inline:"center",behavior:"instant"})`);
    const reachable = await evaluate(`(() => {
      const element = (${expression}), r = element.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return r.width > 0 && r.height > 0 && !!hit && element.contains(hit);
    })()`);
    assert(reachable, label + " is clipped or covered.");
    await evaluate(`(${expression}).click()`);
    console.log("Browser checked", label);
  }
  async function fill(selector, value) {
    await click(`document.querySelector(${JSON.stringify(selector)})`, selector);
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).focus()`);
    await cdp("Input.insertText", { text: value });
    await until(`document.querySelector(${JSON.stringify(selector)})?.value === ${JSON.stringify(value)}`, "filled " + selector);
  }
  await cdp("Runtime.enable"); await cdp("Page.enable"); await cdp("Network.enable");
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `
    window.SpeechRecognition = class {
      start() { window.testRecognition = this; setTimeout(() => this.onstart?.(), 0); }
      stop() { this.onend?.(); }
      abort() { this.onend?.(); }
    };
  ` });
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  // Some Windows headless browsers keep Page.navigate pending until the page
  // commits. Navigate from the page and wait for the hydrated controls.
  void evaluate(`location.href = ${JSON.stringify(base)}`).catch(() => {});
  await until("document.querySelector('.auth-entry input[type=email]')", "sign-in entry");
  assert.equal(await evaluate("document.querySelector('.workspace, .topbar, .chat-panel, #catalog')"), null,
    "The studio must not mount before sign-in.");
  assert.equal(await evaluate("document.querySelector('.auth-entry [aria-label=\"Close dialog\"]')"), null,
    "The entry screen must not be dismissible.");
  await click(findButton("Use Demo Account", ".auth-entry button"), "demo sign-in");
  await until("document.querySelector('.starter-list button')", "studio");
  for (const [width, height] of [[1366, 768], [1440, 900]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    const layout = await evaluate(`(() => {
      const visible = (element, parent) => {
        if (!element || !parent) return false;
        const r = element.getBoundingClientRect(), p = parent.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.top >= p.top - 1 && r.bottom <= p.bottom + 1 &&
          r.left >= p.left - 1 && r.right <= p.right + 1;
      };
      const viewport = { getBoundingClientRect: () => ({ top: 0, left: 0, right: innerWidth, bottom: innerHeight }) };
      return { height: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth,
        viewportHeight: innerHeight, viewportWidth: innerWidth,
        starters: [...document.querySelectorAll('.starter-list button')].every(e => visible(e, document.querySelector('.chat-scroll'))),
        controls: ['.composer-field', '.catalog-tabs', '.catalog-pinned .search-field', '.catalog-content .catalog-filter',
          '.drawer-panel', '.genie-hero'].every(s => visible(document.querySelector(s), viewport)) };
    })()`);
    assert(layout.height <= height + 1 && layout.width <= width + 1, "Page overflow: " + JSON.stringify(layout));
    assert(layout.starters && layout.controls, "Clipped studio controls: " + JSON.stringify(layout));
    console.log("Browser checked single-screen layout", width, height);
  }
  await click('document.querySelector(\'[aria-label="Start dictation"]\')', "start dictation");
  await until("window.testRecognition?.onresult", "dictation session");
  await evaluate("window.testRecognition.onresult({results: [[{transcript: 'मुझे डोसा चाहिए'}]]})");
  await until(`document.querySelector('[aria-label="Message Genie"]').value === 'मुझे डोसा चाहिए'`, "dictation fills draft");
  assert.equal(await evaluate("document.querySelectorAll('.message').length"), 0, "Dictation must not send");
  await click('document.querySelector(\'[aria-label="Stop dictation"]\')', "stop dictation");
  await evaluate(`(() => { const e = document.querySelector('[aria-label="Message Genie"]');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(e, '');
    e.dispatchEvent(new Event('input', {bubbles: true})); })()`);
  await until("document.querySelector('.account-pill')", "account pill");
  await click("document.querySelector('.account-pill')", "account menu");
  await until("document.querySelector('.account-dropdown')", "account dropdown");
  await click("document.querySelector('.account-pill')", "close account menu");
  await click(findButton("Menu", "#catalog button"), "menu tab");
  await click(findButton("Choose restaurant", "#catalog button"), "dish comparison");
  await click(findButton("Add to cart", "#catalog button"), "add catalog dish");
  await until("document.querySelector('.cart-item')", "active cart");
  await click(findButton("Share Group Cart Link"), "share group cart");
  await until("document.querySelector('[aria-label=\"Group cart link\"]')?.value", "share link");
  const link = await evaluate("document.querySelector('[aria-label=\"Group cart link\"]')?.value");
  await click(findButton("Clear cart"), "clear cart");
  await until("document.querySelector('.empty-cart')", "empty cart");
  await click(findButton("Plan a ₹700 party combo"), "group starter");
  await click(findButton("Add all to cart"), "group plan");
  await until("document.querySelector('.cart-item')", "combo in cart");
  await click(findButton("Preview order"), "preview order");
  await click(findButton("Cancel", ".drawer-panel .preview-actions button"), "dismiss drawer preview");
  await evaluate("document.querySelector('[aria-label=\"Message Genie\"]').focus()");
  await cdp("Input.insertText", { text: "Preview my order" });
  await click("document.querySelector('[aria-label=\"Send message\"]')", "request chat preview");
  await click(findButton("Confirm & Place Order", ".message .preview-actions button"), "confirm chat order");
  await until("document.querySelector('.order-track')", "live order tracker");
  await until("document.querySelector('.chat-order-status')", "chat order tracker");
  await click(findButton("Cancel order", ".drawer-panel button"), "cancel order review");
  await until("document.querySelector('dialog[open] .refund-policy')", "refund policy");
  await click(findButton("Confirm cancellation", "dialog[open] button"), "confirm cancellation");
  await until("document.querySelector('.order-track')?.textContent.includes('CANCELLED')", "cancelled order");
  await evaluate("document.querySelector('[aria-label=\"Message Genie\"]').focus()");
  await cdp("Input.insertText", { text: "Show top-rated South Indian meals" });
  await click("document.querySelector('[aria-label=\"Send message\"]')", "send recommendation request");
  await until("document.querySelector('.recommendation-card .trust-badges')", "verified recommendations");
  await click("document.querySelector('.tool-trace-summary > summary')", "tool trace");
  await until("document.querySelector('.tool-trace-summary[open]')", "expanded tool trace");
  await click("document.querySelector('[aria-label=\"Your profile\"]')", "profile");
  await until("document.querySelector('dialog[open]')", "preferences dialog");
  await click("document.querySelector('[aria-label=\"Close dialog\"]')", "close preferences");
  void evaluate(`location.href = ${JSON.stringify(link)}`).catch(() => {});
  await until("document.querySelector('.shared-cart-form')", "shared cart link");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await until("document.querySelector('.shared-cart-panel')", "mobile shared cart");
  const widths = await evaluate("({ viewport: innerWidth, page: document.documentElement.scrollWidth })");
  assert(widths.page <= widths.viewport + 1, "Horizontal overflow on mobile: " + JSON.stringify(widths));
  await click("document.querySelector('.account-pill')", "mobile account menu");
  await click(findButton("Switch Account / Sign out"), "sign out");
  await until("document.querySelector('.auth-entry input[type=email]')", "sign-in entry after sign-out");
  assert.equal(await evaluate("document.querySelector('.workspace, .topbar, .chat-panel, #catalog')"), null);
  await click(findButton("Create Account", ".auth-entry button"), "create account tab");
  await fill('.auth-entry input[autocomplete="name"]', "Browser Guest");
  await fill('.auth-entry input[type="email"]', "browser-guest@example.com");
  await fill('.auth-entry input[autocomplete="new-password"]', "BrowserPassword123");
  await fill('.auth-entry input[autocomplete="street-address"]', "12 Test Street");
  await click(findButton("Create Account", ".auth-entry form button"), "submit account");
  await until("document.querySelector('.starter-list button')", "studio after account creation");
  await click("document.querySelector('[aria-label=\"Your profile\"]')", "new user profile");
  await click(findButton("Cancellation & Refund Policy", "dialog[open] button"), "profile refund policy");
  await until("document.querySelector('dialog[open] .refund-policy')", "profile policy visible");
  await click("document.querySelector('[aria-label=\"Close dialog\"]')", "close profile");
  assert.deepEqual(errors, [], "Browser errors");
  console.log("PASS browser desktop/mobile flows, shared cart, checkout and account switch. No console or HTTP errors.");
} finally {
  socket?.close();
  if (browser.exitCode === null) {
    const exited = new Promise((done) => browser.once("exit", done));
    browser.kill();
    await exited;
  }
  if (dirname(resolve(profile)) !== resolve(tmpdir()) || !basename(profile).startsWith("twiggy-ui-")) {
    throw new Error("Unexpected browser profile path.");
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 });
}
