"use strict";
/* Captures with headless Chrome via CDP, one browser for all states.
   Repo pattern: prefers-reduced-motion freezes the animations and the states
   come from the window.GREGAL.* hooks (not film UI). The window is sized so
   that the picture is exactly 1920 x 800, like the frames without black bars.
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const STATES = {
  "harbour": "C.go('flight', 'harbour')",
  "sheet": "C.go('flight', 'harbour'); C.key('Enter')",
  "map": "C.go('flight', 'map')",
  "climb": "C.go('flight', 'climb')",
  "ice": "C.go('flight', 'climb'); C.S.climb = 1.2; C.step(0)",
  "range": "C.S.boards = []; C.go('field', 'range'); C.S.aim = [170, 262]; C.key('Enter'); C.S.aim = [293, 250]; C.key('Enter'); C.S.aim = [659, 324]; C.step(0)",
  "valley": "C.go('field', 'valley')",
  "table": "C.go('table', 'holo')",
  "keys": "C.go('table', 'keys')",
  "board": "C.go('board', 'pod')",
  "phone-harbour": "C.go('flight', 'harbour')",
  "phone-map": "C.go('flight', 'map')",
  "phone-climb": "C.go('flight', 'climb')",
  "phone-range": "C.go('field', 'range')",
  "phone-valley": "C.go('field', 'valley')",
  "phone-table": "C.go('table', 'holo')",
  "phone-keys": "C.go('table', 'keys')",
  "phone-board": "C.go('board', 'pod')",
};
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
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
  const port = server.address().port;
  const profile = fs.mkdtempSync("/tmp/capture-gregal-");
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
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(JSON.stringify(m.params.args));
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(m.params.entry.text + " " + m.params.entry.url);
    };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) problems.push(r.exceptionDetails.exception?.description);
      return r.result.value;
    };
    for (const d of ["Page", "Runtime", "Log"]) await send(d + ".enable");
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const phone = name.startsWith("phone");
      await send("Emulation.setDeviceMetricsOverride", phone
        ? { width: 360, height: 800, deviceScaleFactor: 2, mobile: true } : { width: 1920, height: 1000, deviceScaleFactor: 1, mobile: false });
      await send("Page.navigate", { url: `http://127.0.0.1:${port}/iron-man-jarvis/` });
      await sleep(500);
      await run("document.fonts.ready.then(() => 1)");
      await run(`{ const C = window.GREGAL; ${STATES[name]}; }`);
      await sleep(250);
      const box = await run("(() => { const r = document.getElementById('pov').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, over: document.documentElement.scrollWidth - innerWidth }; })()");
      if (box.over > 0) problems.push(`${name}: ${box.over} px of sideways scroll`);
      const { over, ...rect } = box;
      const clip = phone ? { x: 0, y: 0, width: 360, height: 800, scale: 1 } : { ...rect, scale: 1 };
      const shot = await send("Page.captureScreenshot", { format: "png", clip, captureBeyondViewport: phone });
      const file = path.join(outDir, `cap_${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(file, Math.round(box.width) + "x" + Math.round(box.height));
    }
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors");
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
