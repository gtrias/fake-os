"use strict";
/* Deterministic captures with headless Chrome via CDP (native Node
   WebSocket), same pattern as eva-magi/capture.js. Each screen is cropped at
   the width given below, with prefers-reduced-motion so that nothing is
   caught mid-animation.
   Serve the repo first: python3 -m http.server 8741
   Usage: node capture.js <out-dir> [port]
          node capture.js --probe <width> <out.png> [port]
   Exits with 1 if the page logs an error or requests another origin. */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const STATES = {
  bridge_status: ["bridge", "", "bridgeStatus", 1080],
  bridge_probes: ["bridge", "", "bridgeProbes", 1080],
  helm_auto: ["helm", "", "helmScreen", 1120],
  helm_manual: ["helm", "document.getElementById('helmManual').click()", "helmScreen", 1120],
  boat_calm: ["boat", "document.getElementById('boatReset').click()", "boatScreen", 1520],
  boat_armed: ["boat", "document.getElementById('boatArm').click(); BALANDRA.setCount(18)", "boatScreen", 1520],
  chair_page: ["chair", "", "chairScreen", 1240],
  chair_call: ["chair", "document.getElementById('chairCall').click()", "chairScreen", 1240],
  jump: ["jump", "", "jumpScreen", 1100],
  visor_collect: ["visor", "", "visorScreen", 1366],
  visor_charge: ["visor", "BALANDRA.setHeading(215); document.getElementById('visorCharge').click(); BALANDRA.setPower(3)", "visorScreen", 1366],
  visor_alert: ["visor", "document.getElementById('visorCollect').click(); BALANDRA.setHeading(123); BALANDRA.setPower(6); document.getElementById('visorAlert').click()", "visorScreen", 1366],
  probe_idle: ["probe", "", "probeScreen", 1100],
  probe_result: ["probe", "BALANDRA.setProbeTime(1720)", "probeScreen", 1100],
  probe_match: ["probe", "BALANDRA.setProbeTime(2640)", "probeScreen", 1100],
  gauge: ["gauge", "", "gaugeScreen", 760],
  gauge_warning: ["gauge", "BALANDRA.setGauge(0)", "gaugeScreen", 760],
};

const args = process.argv.slice(2);
const probe = args[0] === "--probe" ? { width: Number(args[1]), out: args[2] } : null;
const outDir = probe ? path.dirname(probe.out) : args[0];
const HTTP_PORT = Number(args[probe ? 3 : 1]) || 8741;
if (!outDir) { console.error("usage: capture.js <out-dir> [port]"); process.exit(2); }

const PORT = 9222 + Math.floor(Math.random() * 400);
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars", "--disable-gpu",
  "--no-first-run", "--user-data-dir=/tmp/capture-balandra-" + PORT, "about:blank",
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
    : { width: 1600, height: 1500, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: origin + "walle-axiom/" });
  await sleep(700);

  const shoot = async (file, clip) => {
    const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    fs.writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  };
  if (probe) {
    const views = [];
    for (const v of ["bridge", "helm", "boat", "chair", "jump", "visor", "probe", "gauge"]) {
      await run(`BALANDRA.show('${v}')`);
      await sleep(200);
      views.push(await run("({view: BALANDRA.view, scrollWidth: document.documentElement.scrollWidth, inner: innerWidth, height: document.documentElement.scrollHeight})"));
      await shoot(probe.out.replace(/\.png$/, `_${v}.png`));
    }
    console.log(JSON.stringify(views));
  } else {
    fs.mkdirSync(outDir, { recursive: true });
    for (const [name, [view, code, id, width]] of Object.entries(STATES)) {
      await run(`BALANDRA.show('${view}'); ${code}; (() => { const n = document.getElementById('${id}'); n.style.cssText += ';width:${width}px;min-width:${width}px;max-width:none;flex:none;border-radius:0;box-shadow:none'; n.scrollIntoView({ block: 'center' }); })()`);
      await sleep(200);
      const clip = await run(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
      await shoot(path.join(outDir, name + ".png"), clip);
    }
    console.log(Object.keys(STATES).length + " captures in " + outDir);
  }
  ws.close();
  if (problems.length) { console.error("page problems:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("console clean, no requests to other origins");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => chrome.kill("SIGTERM"));
