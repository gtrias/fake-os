"use strict";
/* Deterministic captures with headless Chrome via CDP (native Node
   WebSocket), same pattern as eva-magi/capture.js: the 4:3 screen at the size
   of the reference captures, with the cursor lit.
   Serve the repo first: python3 -m http.server 8741
   Usage: node capture.js <out-dir> [port] [width]
          node capture.js --probe <width> <out.png> [port]
   Exits with 1 if the page logs an error or requests another origin. */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

/* second of the sequence, optional line typed by the visitor */
const STATES = {
  page1_start: [16.95],
  page1_full: [54.9],
  page2_typing: [90.2],
  page2_full: [107.4],
  page3_typing: [140.3],
  page3_late: [152.6],
  page4_cursor: [158.7],
  page4_full: [179.2],
  closing: [999],
  typed_help: [46.9, "help"],
};

const args = process.argv.slice(2);
const probe = args[0] === "--probe" ? { width: Number(args[1]), out: args[2] } : null;
const outDir = probe ? path.dirname(probe.out) : args[0];
const HTTP_PORT = Number(args[probe ? 3 : 1]) || 8741;
const WIDTH = Number(args[2]) || 1024;
if (!outDir) { console.error("usage: capture.js <out-dir> [port]"); process.exit(2); }

const PORT = 9222 + Math.floor(Math.random() * 400);
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars", "--disable-gpu",
  "--no-first-run", "--user-data-dir=/tmp/capture-glowworm-" + PORT, "about:blank",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      page = list.find((t) => t.type === "page");
    } catch { /* chrome still booting */ }
    if (!page) await sleep(250);
  }
  if (!page) throw new Error("CDP endpoint not responding");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const pending = new Map();
  const problems = [];
  const origin = `http://127.0.0.1:${HTTP_PORT}/`;
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(JSON.stringify(m.params.args));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
      problems.push(m.params.entry.text + " " + m.params.entry.url);
    }
    if (m.method === "Network.requestWillBeSent" && !/^data:/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) problems.push("request to " + m.params.request.url);
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    pending.set(++id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description);
    return r.result.result.value;
  };
  for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
  await send("Emulation.setDeviceMetricsOverride", probe
    ? { width: probe.width, height: 740, deviceScaleFactor: 2, mobile: true }
    : { width: WIDTH + 100, height: WIDTH, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: origin + "aperture-still-alive/" });
  await sleep(700);

  const shoot = async (file, clip) => {
    const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    fs.writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  };
  const show = async ([t, line]) => {
    await run(`(() => { const L = GLOWWORM, order = document.getElementById("order");
      L.pause(); L.seek(Math.min(${t}, L.END)); order.value = ${JSON.stringify(line || "")}; L.submit(); order.blur(); })()`);
    await sleep(120);
  };
  await run("document.head.insertAdjacentHTML('beforeend', '<style>.cursor{animation:none!important}</style>')");
  if (probe) {
    await show(STATES.page2_full);
    console.log(JSON.stringify(await run("({ scrollWidth: document.documentElement.scrollWidth, inner: innerWidth, height: document.documentElement.scrollHeight })")));
    await shoot(probe.out);
  } else {
    fs.mkdirSync(outDir, { recursive: true });
    await run(`(() => { const f = document.querySelector(".fit"); f.style.cssText = "width:${WIDTH}px;height:${WIDTH * 0.75}px;margin:auto"; })()`);
    for (const [name, state] of Object.entries(STATES)) {
      await show(state);
      const clip = await run("(() => { const r = document.getElementById('screen').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
      await shoot(path.join(outDir, name + ".png"), clip);
    }
    console.log(Object.keys(STATES).length + " captures in " + outDir);
  }
  ws.close();
  if (problems.length) { console.error("page problems:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("console clean, no requests to other origins");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => chrome.kill("SIGTERM"));
