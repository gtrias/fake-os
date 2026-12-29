"use strict";
/* Deterministic captures with headless Chrome via CDP (native Node
   WebSocket), same pattern as br2049-lapd/capture.js, with
   prefers-reduced-motion so that nothing is caught mid-animation. Each screen
   has the scale of its still: 1 px of the drawing is 1 px of the capture.
   Serve the repo first: python3 -m http.server 8741
   Usage: node capture.js <out-dir> [port]
          node capture.js --probe <width> <out.png> [port]
   Exits with 1 if the page logs an error or requests another origin. */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const K = "const k = (...a) => a.forEach((key) => window.dispatchEvent(new KeyboardEvent('keydown', { key })));";
/* The room is stopped at a moment instead of waiting for it. */
const HOLD_AT = (phase, leg) => `Object.assign(SNOWDRIFT.R, { phase: '${phase}', leg: ${leg}, t: -1e9 })`;
/* name: [view, code run before the shot] */
const STATES = {
  lock: ["desk", ""],
  wrong: ["desk", "k(...'SHARK', 'Enter', ...'WAL')"],
  granted: ["desk", "k(...'RUS', 'Enter')"],
  table: ["desk", "k('Enter')"],
  refused: ["desk", "k('Enter')"],
  plotted: ["desk", "k('l', 'Enter')"],
  idle: ["room", ""],
  uplink: ["desk", "k('Enter')"],
  aimed: ["desk", "k('ArrowRight', 'ArrowRight', 'ArrowDown')"],
  moving: ["room", "SNOWDRIFT.open('desk'); k('Enter'); " + HOLD_AT("hold", 1)],
  ready: ["room", HOLD_AT("ready", 2)],
  position: ["room", "k('3')"],
  lamp: ["room", "k('4')"],
  dish: ["room", "k('5')"],
  opening: ["room", "k('0'); SNOWDRIFT.R.phase = 'opening'; SNOWDRIFT.R.t = 2000"],
  fault: ["room", "k('0'); " + HOLD_AT("fault", 2) + "; SNOWDRIFT.S.ring = false"],
  notice: ["room", "k('1')"],
  caught: ["room", "k('5')"],
  after: ["desk", ""],
  visor: ["visor", ""],
  found: ["visor", "SNOWDRIFT.V.x = 66; SNOWDRIFT.V.y = 44; SNOWDRIFT.V.zoom = 4"],
  printed: ["visor", "k('p')"],
};

const args = process.argv.slice(2);
const probe = args[0] === "--probe" ? { width: Number(args[1]), out: args[2] } : null;
const outDir = probe ? path.dirname(probe.out) : args[0];
const HTTP_PORT = Number(args[probe ? 3 : 1]) || 8741;
if (!outDir) { console.error("usage: capture.js <out-dir> [port]"); process.exit(2); }

const PORT = 9222 + Math.floor(Math.random() * 400);
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars", "--disable-gpu",
  "--no-first-run", "--user-data-dir=/tmp/capture-snowdrift-" + PORT, "about:blank",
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
    : { width: 2000, height: 1600, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: origin + "goldeneye-severnaya/" });
  for (let i = 0; i < 60 && !(await run("!!window.SNOWDRIFT")); i++) await sleep(100);

  if (!probe) fs.mkdirSync(outDir, { recursive: true });
  const shoot = async (file, clip) => {
    const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    fs.writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  };
  if (problems.length) throw new Error(problems.join("\n"));
  const shots = [];
  for (const [name, [view, code]] of Object.entries(STATES)) {
    await run(`SNOWDRIFT.open('${view}'); (() => { ${K} ${code} })(); SNOWDRIFT.open('${view}')`);
    if (!probe) await run(`(() => { const n = document.getElementById('${view}Screen'); const w = '${view}' === 'desk' ? 1296 : 1920; n.style.cssText += ';width:' + w + 'px;min-width:' + w + 'px;max-width:none'; })()`);
    await sleep(200);
    if (probe) {
      const m = await run("({ wide: document.documentElement.scrollWidth, tall: document.documentElement.scrollHeight })");
      if (m.wide > probe.width) problems.push(`${name}: ${m.wide} px wide`);
      shots.push(name + " " + m.tall);
      await shoot(probe.out.replace(/\.png$/, `_${name}.png`));
    } else {
      const clip = await run(`(() => { const r = document.getElementById('${view}Screen').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
      await shoot(path.join(outDir, name + ".png"), clip);
      shots.push(name);
    }
  }
  console.log(shots.length + " captures: " + shots.join(", "));
  ws.close();
  if (problems.length) { console.error("page problems:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("console clean, no requests to other origins");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => chrome.kill("SIGTERM"));
