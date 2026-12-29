"use strict";
/* Deterministic captures with headless Chrome via CDP (native Node
   WebSocket), same pattern as walle-axiom/capture.js. Each screen is 1500 px wide, with prefers-reduced-motion so that nothing is
   caught mid-animation.
   Serve the repo first: python3 -m http.server 8741
   Usage: node capture.js <out-dir> [port]
          node capture.js --probe <width> <out.png> [port]
   Exits with 1 if the page logs an error or requests another origin. */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const K = "const k = (...a) => a.forEach((key) => window.dispatchEvent(new KeyboardEvent('keydown', { key })));";
const FIND = "k('r', 'Enter', '4', 'a', 'ArrowRight', '8', 'b', 'Enter');";
/* name: [view, keys pressed before the shot] */
const STATES = {
  error: ["archive", ""],
  strips: ["archive", "k('Enter')"],
  sides: ["archive", "k('4', 'a', 'ArrowRight', '8', 'b')"],
  lens: ["archive", "k('ArrowLeft', '1', 'z')"],
  readout: ["archive", "k('z');" + FIND],
  record: ["archive", "k('4')"],
  match: ["archive", "k('v')"],
  tally: ["archive", "k('3')"],
  origin: ["archive", "k('1')"],
  differ: ["archive", "k('Escape', '6', 'b', 'Enter', 'v')"],
  dash: ["dash", ""],
  hand: ["dash", "k('ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowUp', '1')"],
  call: ["dash", "k('0', 'p', 'c')"],
  order: ["dash", "k('c', 'm')"],
  flight: ["dash", "k('c', 'm', '1')"],
  engines: ["dash", "k('2')"],
  file: ["dash", "k('3')"],
};

const args = process.argv.slice(2);
const probe = args[0] === "--probe" ? { width: Number(args[1]), out: args[2] } : null;
const outDir = probe ? path.dirname(probe.out) : args[0];
const HTTP_PORT = Number(args[probe ? 3 : 1]) || 8741;
if (!outDir) { console.error("usage: capture.js <out-dir> [port]"); process.exit(2); }

const PORT = 9222 + Math.floor(Math.random() * 400);
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars", "--disable-gpu",
  "--no-first-run", "--user-data-dir=/tmp/capture-bessona-" + PORT, "about:blank",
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
    : { width: 1600, height: 1400, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: origin + "br2049-lapd/" });
  await sleep(700);

  if (!probe) fs.mkdirSync(outDir, { recursive: true });
  const shoot = async (file, clip) => {
    const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    fs.writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  };
  const shots = [];
  for (const [name, [view, code]] of Object.entries(STATES)) {
    await run(`BESSONA.open('${view}'); (() => { ${K} ${code} })()`);
    if (!probe) await run(`(() => { const n = document.getElementById('${view}Screen'); n.style.cssText += ';width:1500px;min-width:1500px;max-width:none'; })()`);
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
