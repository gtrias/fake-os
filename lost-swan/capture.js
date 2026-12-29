"use strict";
/* Captures with headless Chrome via CDP, plus three real visits: by
   keyboard, by pointer on the deck, and by pointer at 360 px. States are set with window.VETLLA.* (not terminal UI).
   Usage: node capture.js <out-dir> */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const outDir = process.argv[2];
if (!outDir) { console.error("usage: capture.js <out-dir>"); process.exit(2); }

const type = (text) => `for (const c of ${JSON.stringify(text)}) V.press(c)`;
const STATES = {
  "waiting": "V.S.left = V.ROUND",
  "typed": `V.S.left = 80000; ${type("7 12 19 31")}`,
  "full-line": `V.S.left = 80000; ${type("888888888888888888888888888888")}`,
  "dark": "V.S.left = 1; V.S.held = false; V.advance(1); V.draw()",
  "phone-waiting": "V.S.left = V.ROUND",
  "phone-typed": `V.S.left = 80000; ${type("7 12 19 31 38 54")}`,
  "phone-dark": "V.S.left = 1; V.S.held = false; V.advance(1); V.draw()",
  "page-1280": `V.S.left = 80000; ${type("7 12 19")}`,
};
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (file.endsWith(path.sep)) file += "index.html";
  fs.readFile(file, (err, data) => {
    res.writeHead(err ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(err ? "" : data);
  });
});

async function main() {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const profile = fs.mkdtempSync("/tmp/capture-vetlla-");
  const chrome = spawn("google-chrome-stable", ["--headless=new", "--remote-debugging-port=0", "--hide-scrollbars", "--disable-gpu",
    "--no-first-run", "--user-data-dir=" + profile, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  try {
    const debug = await new Promise((resolve, reject) => {
      let text = "";
      chrome.stderr.on("data", (d) => { const m = /127\.0\.0\.1:(\d+)/.exec(text += d); if (m) resolve(m[1]); });
      setTimeout(() => reject(new Error("Chrome did not start")), 20000).unref();
    });
    const page = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json()).find((t) => t.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    const waiting = new Map(), problems = [];
    let id = 0;
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id) { waiting.get(m.id)(m.result); waiting.delete(m.id); }
      if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) problems.push(JSON.stringify(m.params.args));
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(m.params.entry.text + " " + m.params.entry.url);
      if (m.method === "Network.requestWillBeSent" && !m.params.request.url.startsWith(origin) && !m.params.request.url.startsWith("data:")) problems.push("request to " + m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) problems.push(r.exceptionDetails.exception?.description);
      return r.result.value;
    };
    const open = async (width, height, scale, reduce) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: width < 500 });
      await send("Page.navigate", { url: origin + "/lost-swan/" });
      await sleep(400);
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });

    for (const [name, state] of Object.entries(STATES)) {
      const phone = name.startsWith("phone"), whole = phone || name.startsWith("page");
      if (phone) await open(360, 740, 3, true); else await open(1280, whole ? 900 : 1400, whole ? 1 : 1125 / 1000 * 2, true);
      await run(`{ const V = window.VETLLA; V.S.held = true; ${state}; if (V.S.line) V.S.say = V.SAY.open; else if (!V.S.out) V.S.say = V.SAY.taken; V.draw(); }`);
      await sleep(150);
      const over = await run("document.documentElement.scrollWidth - innerWidth");
      if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const box = await run("(() => { const r = document.getElementById('set').getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; })()");
      const height = await run("document.documentElement.scrollHeight");
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: whole ? { x: 0, y: 0, width: phone ? 360 : 1280, height, scale: 1 } : { ...box, scale: 1 } });
      const file = path.join(outDir, `cap_${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(file, `${box.width}x${box.height}, page ${height}`);
    }

    for (const [w, h] of [[320, 640], [360, 740], [680, 900], [681, 900], [700, 1300], [1010, 1400], [1011, 1400], [1280, 720], [1920, 1080]]) {
      await open(w, h, 1, false);
      const over = await run("document.documentElement.scrollWidth - innerWidth");
      if (over > 0) problems.push(`${w}x${h}: ${over} px of sideways scroll`);
    }

    /* ---- three real visits ---- */
    const CODES = { Enter: 13, Backspace: 8, " ": 32, Tab: 9 };
    const key = async (k) => {
      const p = { key: k, windowsVirtualKeyCode: CODES[k] || k.toUpperCase().charCodeAt(0), ...(k.length === 1 ? { text: k } : k === "Enter" ? { text: "\r" } : {}) };
      await send("Input.dispatchKeyEvent", { type: "keyDown", ...p });
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...p });
    };
    const click = async (find) => {
      const p = await run(`(() => { const b = ${find}; b.scrollIntoView({ block: "nearest" }); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; })()`);
      for (const t of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: t, button: "left", clickCount: 1, x: p.x, y: p.y });
      return p;
    };
    const expect = async (label, test) => { await sleep(160); if (!await run(test)) problems.push(`${label}: did not happen (${await run("JSON.stringify(VETLLA.S)")})`); };
    for (const [name, width, height, deck] of [["keyboard", 1280, 900], ["pointer on the deck", 1280, 900, "#keys"], ["pointer, 360 px", 360, 740, "#pad"]]) {
      await open(width, height, 1, false);
      let small = 99;
      const hit = async (c) => {
        if (!deck) return key(c);
        const label = { " ": "Space", Enter: "EXECUTE", Backspace: "Take one back" }[c] || c;
        const p = await click(`[...document.querySelectorAll("${deck} button")].find((b) => (b.getAttribute("aria-label") || b.textContent) === "${label}")`);
        small = Math.min(small, p.w, p.h);
      };
      const typeIn = async (text) => { for (const c of text) await hit(c); };
      await hit("7"); await expect(name + ": early key ignored", "VETLLA.S.line === '' && VETLLA.S.say === VETLLA.SAY.early");
      if (deck) await click("document.getElementById('skip')");
      else { await run("document.getElementById('skip').focus()"); await key("Enter"); }
      await expect(name + ": window open", "VETLLA.isOpen()");
      await typeIn("7 12 18"); await hit("Backspace"); await hit("9");
      await expect(name + ": typing and back", "VETLLA.S.line === '7 12 19'");
      await hit("Enter"); await expect(name + ": wrong sequence", "VETLLA.S.line === '' && VETLLA.S.say === VETLLA.SAY.wrong && VETLLA.isOpen()");
      await typeIn(await run("VETLLA.SEQUENCE")); await hit("Enter");
      await expect(name + ": taken", "VETLLA.S.say === VETLLA.SAY.taken && !VETLLA.isOpen()");
      await run("VETLLA.S.left = 200"); await sleep(250); await expect(name + ": dark at zero", "VETLLA.S.out");
      await click("document.getElementById('skip')"); await expect(name + ": lit again", "!VETLLA.S.out && VETLLA.S.left > VETLLA.WINDOW - 1000");
      await click("document.getElementById('sound')"); await expect(name + ": sound on", "VETLLA.S.sound");
      console.log(`${name}: visit done${deck ? `, smallest key ${Math.round(small)} px` : ""}`);
    }
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no requests to other hosts");
    process.exitCode = problems.length ? 1 : 0;
  } finally {
    const gone = new Promise((r) => chrome.once("exit", r));
    chrome.kill("SIGTERM");
    await gone;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    server.close();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
