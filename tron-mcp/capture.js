"use strict";
/* Deterministic captures with headless Chrome via CDP (native Node
   WebSocket), same pattern as matrix/capture.js. The screen is cropped
   and saved at 1920 x 864, the shape of the film's frame, with
   prefers-reduced-motion so that nothing is caught mid-animation.
   Serve the repo first: python3 -m http.server 8741
   Usage: node capture.js <out-dir> [port]
          node capture.js --probe <width> <out.png> [port]
   Exits with 1 if the page logs an error or requests another origin. */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ASK = "CUSTOS.show('desk'); Object.assign(CUSTOS.s1, {stage:'rest', voice:null, glass:null}); CUSTOS.openKeys(); [...'A DIRECT LINE TO'].forEach(CUSTOS.typeKey);";
const insert = (id, pic, more = "") => `CUSTOS.s1.stage='open'; CUSTOS.speak('${id}'); CUSTOS.s1.voice.pic=${pic ? `'${pic}'` : null}; ${more} CUSTOS.show('voice')`;
const type = (text) => `(() => { const i = document.getElementById('s2Input'); i.value = '${text}'; i.dispatchEvent(new Event('input')); })();`;
const enter = "document.getElementById('s2Input').dispatchEvent(new KeyboardEvent('keydown', {key:'Enter'}));";
const STATES = {
  desk: ASK + "CUSTOS.show('desk')",
  keys: ASK,
  door: "Object.assign(CUSTOS.s1, {stage:'rest', voice:null, glass:null}); CUSTOS.openDoor()",
  voice_flow: insert("firms", "flow"),
  voice_paper: insert("reeve", "paper"),
  voice_squares: insert("firms", "squares"),
  voice_harbour: insert("want", "harbour"),
  voice_beam: insert("beam", "beam"),
  voice_key: insert("who", "key"),
  terminal_request: "CUSTOS.setView('s2');" + type("ACCESS CODE 9") + enter + type("PASSWORD HERO"),
  terminal_withdrawn: "CUSTOS.setView('s2');" + type("RELEASE LANTERN") + enter,
  terminal_reply: "CUSTOS.setView('s2');" + enter + type("FIND LANTERN") + enter,
  laser_scan: "CUSTOS.setView('s3'); CUSTOS.scan()",
  laser_lock: "CUSTOS.setView('s3'); CUSTOS.scan(); CUSTOS.lock()",
  laser_fire: "CUSTOS.setView('s3'); CUSTOS.scan(); CUSTOS.lock(); CUSTOS.s3.mode='fire'; CUSTOS.setCut(0.45)",
};

const args = process.argv.slice(2);
const probe = args[0] === "--probe" ? { width: Number(args[1]), out: args[2] } : null;
const outDir = probe ? path.dirname(probe.out) : args[0];
const HTTP_PORT = Number(args[probe ? 3 : 1]) || 8741;
if (!outDir) { console.error("usage: capture.js <out-dir> [port]"); process.exit(2); }

const PORT = 9222 + Math.floor(Math.random() * 400);
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars", "--disable-gpu",
  "--no-first-run", "--user-data-dir=/tmp/capture-custos-" + PORT, "about:blank",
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
    : { width: 1920, height: 1300, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: origin + "tron-mcp/" });
  await sleep(700);

  const shoot = async (file, clip) => {
    const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    fs.writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  };
  if (probe) {
    const views = [];
    for (const name of ["desk", "keys", "door", "voice_paper", "voice_squares", "terminal_request", "terminal_withdrawn", "laser_lock", "laser_fire"]) {
      await run(`CUSTOS.setView('s1'); ${STATES[name]}`);
      views.push(await run("({view: CUSTOS.view, scrollWidth: document.documentElement.scrollWidth, inner: innerWidth, height: document.documentElement.scrollHeight})"));
      await sleep(150);
      await shoot(probe.out.replace(/\.png$/, `_${name}.png`));
    }
    console.log(JSON.stringify(views));
  } else {
    fs.mkdirSync(outDir, { recursive: true });
    await run("document.querySelectorAll('.screen').forEach(n => { n.style.width = '1920px'; })");
    for (const [name, code] of Object.entries(STATES)) {
      await run(`CUSTOS.setView('s1'); ${code}`);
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
