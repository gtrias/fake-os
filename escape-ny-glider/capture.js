"use strict";
/* Deterministic captures with headless Chrome via CDP (native Node WebSocket),
   same pattern as bsg-dradis/capture.js, with prefers-reduced-motion so that
   nothing is caught in motion.
   Serve the repo first: python3 -m http.server 8741
   Usage: node capture.js <out-dir> [port]
          node capture.js --probe <width> <out.png> [port]
   Exits with 1 if the page logs an error or requests another origin. */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const AT = "const at = (roof, view, where) => { ESTEL.open('flight'); ESTEL.begin(roof); ESTEL.flight.phase = 'flying'; ESTEL.setView(view); ESTEL.place(where); };";
const STREET = "{ x: -322, y: 160, z: 2915, pitch: -4, speed: 28.3 }";
/* name: [box to capture, width of the box, page script] */
const STATES = {
  island: ["mapScreen", 1568, "ESTEL.open('map');"],
  nose: ["stage", 1200, "ESTEL.open('flight'); ESTEL.begin(0);"],
  street_nose: ["stage", 1200, `at(1, 'nose', ${STREET});`],
  street_tail: ["stage", 1200, `at(1, 'tail', ${STREET});`],
  street_port: ["stage", 1200, `at(1, 'port', ${STREET});`],
  street_starboard: ["stage", 1200, `at(1, 'starboard', ${STREET});`],
  street_down: ["stage", 1200, `at(1, 'down', ${STREET});`],
  impact: ["stage", 1200, "at(0, 'nose', { x: -185, y: 158, z: 1405, pitch: -2, speed: 33 });"],
  touch: ["stage", 1200, "at(0, 'nose', { x: -204, y: 178, z: 1428, yaw: 0, pitch: -6, speed: 29 });"],
  down: ["stage", 1200, "at(0, 'down', { x: -186, y: 200, z: 1533, speed: 29 });"],
  landed: ["stage", 1200, "ESTEL.open('flight'); ESTEL.begin(0); document.getElementById('auto').click(); ESTEL.step(60); document.getElementById('auto').click();"],
  lost: ["stage", 1200, "ESTEL.open('flight'); ESTEL.begin(0); dispatchEvent(new KeyboardEvent('keydown', { key: 's' })); ESTEL.step(60);"],
  neon: ["neonScreen", 1568, "ESTEL.open('map'); ESTEL.begin(0); ESTEL.open('room'); ESTEL.step(24);"],
  lamps: ["lamps", 1400, "ESTEL.open('map'); ESTEL.begin(0); ESTEL.open('room'); ESTEL.step(24);"],
  radars: ["radars", 1200, "ESTEL.open('map'); ESTEL.begin(0); ESTEL.open('room'); ESTEL.step(24);"],
};

const args = process.argv.slice(2);
const probe = args[0] === "--probe" ? { width: Number(args[1]), out: args[2] } : null;
const outDir = probe ? path.dirname(probe.out) : args[0];
const HTTP_PORT = Number(args[probe ? 3 : 1]) || 8741;
if (!outDir) { console.error("usage: capture.js <out-dir> [port]"); process.exit(2); }

const PORT = 9222 + Math.floor(Math.random() * 400);
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars",
  "--no-first-run", "--user-data-dir=/tmp/capture-estel-" + PORT, "about:blank",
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
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(m.params.entry.text + " " + m.params.entry.url);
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
    : { width: 1700, height: 1500, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: origin + "escape-ny-glider/" });
  await sleep(1500);
  if (!await run("ESTEL.picture()")) throw new Error("no WebGL 2 in this Chrome");
  await run("ESTEL.freeze()");

  if (!probe) fs.mkdirSync(outDir, { recursive: true });
  for (const [name, [box, width, code]] of Object.entries(STATES)) {
    if (!probe) await run(`(() => { const n = document.getElementById('${box}'); n.style.cssText = 'flex:none;min-width:0;width:${width}px'; })()`);
    await run(`(() => { ${AT} ${code} ESTEL.paint(); })()`);
    await sleep(250);
    let clip = null;
    if (probe) {
      const wide = await run("document.documentElement.scrollWidth");
      if (wide > probe.width) problems.push(`${name}: ${wide} px wide`);
    } else clip = await run(`(() => { const r = document.getElementById('${box}').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
    const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    if (!shot.result) throw new Error(name + ": " + shot.error.message);
    fs.writeFileSync(probe ? probe.out.replace(/\.png$/, `_${name}.png`) : path.join(outDir, name + ".png"), Buffer.from(shot.result.data, "base64"));
    if (!probe) await run(`document.getElementById('${box}').removeAttribute('style')`);
  }
  console.log(Object.keys(STATES).length + " captures: " + Object.keys(STATES).join(", "));
  ws.close();
  if (problems.length) { console.error("page problems:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("console clean, no requests to other origins");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => chrome.kill("SIGTERM"));
