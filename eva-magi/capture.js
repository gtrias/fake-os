"use strict";
/* Deterministic captures with headless Chrome via CDP (native Node
   WebSocket), same pattern as matrix/capture.js. The 4:3 screen is cropped
   and saved at 1440 x 1080, the size of the reference frames, with
   prefers-reduced-motion so that nothing is caught mid-animation.
   Serve the repo first: python3 -m http.server 8741
   Usage: node capture.js <out-dir> [port]
          node capture.js --probe <width> <out.png> [port]
   Exits with 1 if the page logs an error or requests another origin. */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const STATES = {
  council_green: "TRIAD.freeze({}, null); TRIAD.setCamera('wide')",
  council_split: "TRIAD.freeze({1:'red'}, ['talk','on']); TRIAD.setCamera('wide')",
  council_rejected: "TRIAD.freeze({1:'red',2:'blue',3:'blue'}, ['no','']); TRIAD.setCamera('wide')",
  council_flat: "TRIAD.freeze({1:'red',2:'blue',3:'blue'}, ['no','']); TRIAD.setCamera('flat')",
  breach_1: "TRIAD.freeze({1:'red',2:'red',3:'blue'}, null, {stage:1}); TRIAD.setCamera('close')",
  breach_2: "TRIAD.freeze({1:'red',2:'red',3:'blue'}, null, {stage:2}); TRIAD.setCamera('close')",
  breach_3: "TRIAD.freeze({1:'red',2:'red',3:'blue'}, null, {stage:3}); TRIAD.setCamera('close')",
  recovery: "TRIAD.freezeRecovery(0.45); TRIAD.setCamera('wide')",
  check_two: "TRIAD.setView('s2')",
  check_one: "TRIAD.setView('s2'); [1,2,3].forEach(n => document.getElementById('s2Unit'+n).click())",
  card_emergency: "TRIAD.setView('s3'); TRIAD.showCard('emergency')",
  card_alert: "TRIAD.setView('s3'); TRIAD.showCard('alert')",
  card_refused: "TRIAD.setView('s3'); TRIAD.showCard('refused')",
  card_password: "TRIAD.setView('s3'); TRIAD.showCard('password')",
  card_error: "TRIAD.setView('s3'); TRIAD.showCard('error')",
  card_lost: "TRIAD.setView('s3'); TRIAD.showCard('lost')",
  card_breach: "TRIAD.setView('s3'); TRIAD.showCard('breach')",
  card_trace: "TRIAD.setView('s3'); TRIAD.showCard('trace')",
  sync: "TRIAD.setView('s4'); TRIAD.setPhase(20)",
  sync_locked: "TRIAD.setView('s4'); TRIAD.setPhase(0)",
};

const args = process.argv.slice(2);
const probe = args[0] === "--probe" ? { width: Number(args[1]), out: args[2] } : null;
const outDir = probe ? path.dirname(probe.out) : args[0];
const HTTP_PORT = Number(args[probe ? 3 : 1]) || 8741;
if (!outDir) { console.error("usage: capture.js <out-dir> [port]"); process.exit(2); }

const PORT = 9222 + Math.floor(Math.random() * 400);
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars", "--disable-gpu",
  "--no-first-run", "--user-data-dir=/tmp/capture-triad-" + PORT, "about:blank",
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
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Emulation.setDeviceMetricsOverride", probe
    ? { width: probe.width, height: 740, deviceScaleFactor: 2, mobile: true }
    : { width: 1440, height: 1400, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: origin + "eva-magi/" });
  await sleep(700);

  const shoot = async (file, clip) => {
    const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    fs.writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  };
  if (probe) {
    const views = [];
    for (const v of ["s1", "s2", "s3", "s4"]) {
      await run(`TRIAD.setView('${v}')`);
      views.push(await run("({view: TRIAD.view, scrollWidth: document.documentElement.scrollWidth, inner: innerWidth, height: document.documentElement.scrollHeight})"));
      await sleep(150);
      await shoot(probe.out.replace(/\.png$/, `_${v}.png`));
    }
    console.log(JSON.stringify(views));
  } else {
    fs.mkdirSync(outDir, { recursive: true });
    await run("document.querySelectorAll('.screen').forEach(n => { n.style.width = '1440px'; }); dispatchEvent(new Event('resize'))");
    for (const [name, code] of Object.entries(STATES)) {
      await run(`TRIAD.setView('s1'); ${code}`);
      await sleep(180);
      const clip = await run("(() => { const r = [...document.querySelectorAll('.screen')].find(n => n.offsetParent).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
      await shoot(path.join(outDir, name + ".png"), clip);
    }
    console.log(Object.keys(STATES).length + " captures in " + outDir);
  }
  ws.close();
  if (problems.length) { console.error("page problems:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("console clean, no requests to other origins");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => chrome.kill("SIGTERM"));
