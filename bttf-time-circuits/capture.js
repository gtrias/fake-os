"use strict";
/* Captures with headless Chrome via CDP, one browser for all states, plus one
   whole trip by keyboard and one by pointer. Still states come from
   window.HOMECOMING.show (not film UI).
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const DATES = "next: { m: 10, d: 28, y: 1929, h: 1, min: 24 }, now: { m: 10, d: 28, y: 1969, h: 1, min: 25 }, left: { m: 10, d: 28, y: 1969, h: 1, min: 23 }";
const NOV = "next: { m: 11, d: 8, y: 1935, h: 6, min: 0 }, now: { m: 10, d: 28, y: 1969, h: 1, min: 25 }";
/* name: [script, element, width of that element in the picture] */
const STATES = {
  "rows": [`C.show({ ${DATES} }); COLON(0)`, ".stack"],
  "rows-colon": [`C.show({ ${DATES} }); COLON(1)`, ".stack"],
  "on-dark": [`C.show({ ${NOV} }); LEVEL(0, 0)`, ".stack"],
  "on-digits": [`C.show({ ${NOV} }); LEVEL(2, 0)`, ".stack"],
  "on-month": [`C.show({ ${NOV} }); LEVEL(2, 1)`, ".stack"],
  "on-full": [`C.show({ ${NOV} }); LEVEL(2, 2)`, ".stack"],
  "speed-88": ["C.show({ speed: 88, spark: .05, burst: 0 })", ".dash"],
  "speed-burst": ["C.show({ speed: 88, spark: 1, burst: .05 })", ".dash"],
  "speed-white": ["C.show({ speed: 88, spark: 1, burst: .8 })", ".dash"],
  "speed-arrived": ["C.show({ speed: 88, era: 1, glow: 1 })", ".dash"],
  "speed-83": ["C.show({ speed: 83, era: 1 })", ".dash"],
  "keypad": ["document.getElementById('enterLight').setAttribute('class', 'light white on')", ".pad"],
  "console": ["1", null],
  "phone": ["1", null],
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
  const port = server.address().port;
  const profile = fs.mkdtempSync("/tmp/capture-homecoming-");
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
      if (m.method === "Network.requestWillBeSent" && !m.params.request.url.startsWith(`http://127.0.0.1:${port}/`) && !m.params.request.url.startsWith("data:")) problems.push("request to " + m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) problems.push(r.exceptionDetails.exception?.description);
      return r.result.value;
    };
    const open = async (width, height, reduce) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: width < 800 ? 2 : 1.5, mobile: width < 800 });
      await send("Page.navigate", { url: `http://127.0.0.1:${port}/bttf-time-circuits/` });
      await sleep(900);
      const over = await run("document.documentElement.scrollWidth - innerWidth");
      if (over > 0) problems.push(`${width}: ${over} px of sideways scroll`);
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const phone = name === "phone", [script, sel] = STATES[name];
      await open(phone ? 360 : 1500, phone ? 1150 : 860, false);
      await run(`{ const C = window.HOMECOMING;
        const COLON = (on) => document.querySelectorAll('.colon').forEach((e) => { e.style.animation = 'none'; e.style.opacity = on; });
        const LEVEL = (d, m) => ['next', 'now', 'left'].forEach((k) => C.level(k, d, m));
        ${script}; }`);
      await sleep(200);
      const clip = sel ? await run(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`)
        : { x: 0, y: 0, width: phone ? 360 : 1500, height: phone ? 1150 : 860 };
      const shot = await send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } });
      const file = path.join(outDir, `cap_${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(file, Math.round(clip.width) + "x" + Math.round(clip.height));
    }

    /* Whole trips: type a date, set it, accelerate, jump. */
    const CODES = { Enter: 13, ArrowUp: 38 };
    const key = async (k) => {
      const p = { key: k, windowsVirtualKeyCode: CODES[k] || k.charCodeAt(0), ...(k.length === 1 ? { text: k } : {}) };
      await send("Input.dispatchKeyEvent", { type: "keyDown", ...p });
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...p });
    };
    const press = async (sel) => {
      const at = await run(`(() => { const e = document.querySelector('${sel}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, ...at });
    };
    const rows = "['rowNext', 'rowNow', 'rowLeft'].map((i) => document.getElementById(i).getAttribute('aria-label')).join(' | ')";
    for (const [name, width, reduce] of [["keyboard", 1500, false], ["pointer", 1500, false], ["360 px, reduced motion", 360, true]]) {
      await open(width, 860, reduce);
      const before = await run(rows);
      for (const n of "061219071530") await (name === "keyboard" ? key(n) : press(`#pad [data-do="${n}"]`));
      await (name === "keyboard" ? key("Enter") : press("#pad .enter"));
      await sleep(600);
      const set = await run(rows);
      await (name === "keyboard" ? key("ArrowUp") : press("#go"));
      await run("new Promise((r) => { const w = () => HOMECOMING.S.era === 1 && HOMECOMING.S.drive === 'still' ? r(1) : setTimeout(w, 50); w(); })");
      const end = await run(rows);
      console.log(`${name}:\n  before ${before}\n  set    ${set}\n  after  ${end}`);
      const [n, now, left] = end.split(" | ");
      if (!/12 June 1907, 3:3\d PM/.test(n) || !/12 June 1907, 3:3\d PM/.test(now)) problems.push(`${name}: did not arrive`);
      if (left.split(": ").slice(1).join() !== set.split(" | ")[1].split(": ").slice(1).join()) console.log("  (a minute passed before the jump)");
    }
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests");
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
