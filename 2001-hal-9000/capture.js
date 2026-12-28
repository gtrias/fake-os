"use strict";
/* Captures for compare/ with one headless Chrome over CDP, no server needed.
   Usage: node 2001-hal-9000/capture.js <out-dir> [state ...]
   Prints every console message and exception of the page; exits 1 if any. */
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const out = process.argv[2], wanted = process.argv.slice(3);
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const URL_ = "file://" + path.join(__dirname, "index.html");
const PORT = 9300 + Math.floor(Math.random() * 300);
const profile = fs.mkdtempSync("/tmp/capture-argus-");

/* [viewport w, h, bare, script] — bare states use the size of the film frame */
const STATES = {
  eye: [1280, 720, 1, "ARGUS.setView('eye')"],
  consoleA: [1920, 1080, 1, "ARGUS.setView('console')"],
  consoleB: [1920, 1080, 1, "ARGUS.wall.shown.splice(0,8,2,1,1,1,1,1,1,1);ARGUS.setView('console')"],
  consoleC: [1920, 1080, 1, "ARGUS.wall.shown.splice(0,8,3,2,3,2,2,2,2,2);ARGUS.setView('console')"],
  vitals: [1920, 864, 1, "ARGUS.setView('vitals');ARGUS.mainAction();ARGUS.vit.t=16.6;ARGUS.redraw()"],
  vitalsFlat: [1920, 864, 1, "ARGUS.setView('vitals');ARGUS.mainAction();ARGUS.vit.t=40.6;ARGUS.redraw()"],
  signFault: [1920, 864, 1, "ARGUS.setView('vitals');ARGUS.mainAction();ARGUS.vit.t=10.4;ARGUS.redraw()"],
  signFailing: [1920, 864, 1, "ARGUS.setView('vitals');ARGUS.mainAction();ARGUS.vit.t=28.4;ARGUS.redraw()"],
  signEnded: [1920, 864, 1, "ARGUS.setView('vitals');ARGUS.mainAction();ARGUS.vit.t=51.4;ARGUS.redraw()"],
  plate: [1920, 864, 1, "ARGUS.setView('core')"],
  room: [1480, 1130, 1, "ARGUS.setView('core');ARGUS.mainAction();[3,4,12,13,14,15,16,17].forEach(k=>ARGUS.act('mod:'+k))"],
  message: [1568, 712, 1, "ARGUS.setView('core');ARGUS.mainAction();for(let k=0;k<24;k++)ARGUS.act('mod:'+k)"],
  chess: [1366, 800, 1, "ARGUS.setView('chess')"],
};
for (const v of ["eye", "console", "vitals", "core", "chess"]) {
  STATES["full-" + v] = [1366, 860, 0, `ARGUS.setView('${v}')`];
  STATES["narrow-" + v] = [360, 740, 0, `ARGUS.setView('${v}')`];
}
STATES["narrow-room"] = [360, 740, 0, "ARGUS.setView('core');ARGUS.mainAction();[3,4,12].forEach(k=>ARGUS.act('mod:'+k))"];

const chrome = spawn("google-chrome-stable", ["--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars",
  "--disable-gpu", "--no-first-run", "--allow-file-access-from-files", "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  let page = null;
  for (let i = 0; i < 80 && !page; i++) {
    try { page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === "page"); } catch { /* booting */ }
    if (!page) await sleep(250);
  }
  if (!page) throw new Error("Chrome did not answer");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0, bad = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id) { pending.get(m.id)(m.result || m); pending.delete(m.id); return; }
    if (m.method === "Runtime.exceptionThrown") { bad++; console.log("EXCEPTION", m.params.exceptionDetails.exception?.description); }
    if (m.method === "Runtime.consoleAPICalled" || (m.method === "Log.entryAdded" && m.params.entry.level !== "verbose")) { bad++; console.log("CONSOLE", JSON.stringify(m.params).slice(0, 300)); }
    if (m.method === "Network.requestWillBeSent" && !/^(file|data):/.test(m.params.request.url)) { bad++; console.log("NETWORK", m.params.request.url); }
  };
  await new Promise((r) => { ws.onopen = r; });
  const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  for (const name of wanted.length ? wanted : Object.keys(STATES)) {
    const [w, h, bare, script] = STATES[name];
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: w < 500 ? 2 : 1, mobile: w < 500 });
    await send("Page.navigate", { url: URL_ });
    await sleep(500);
    const r = await send("Runtime.evaluate", { returnByValue: true, expression: `(()=>{${bare ? "document.body.classList.add('bare');" : ""}${script};return [document.documentElement.scrollWidth,document.documentElement.scrollHeight]})()` });
    if (r.exceptionDetails) { bad++; console.log("ERROR", name, r.exceptionDetails.exception.description); }
    await sleep(250);
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: w < 500, ...(w < 500 ? { clip: { x: 0, y: 0, width: 360, height: r.result.value[1], scale: 1 } } : {}) });
    fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(shot.data, "base64"));
    console.log(name, "page", r.result.value?.join("x"));
  }
  ws.close();
  return bad;
}
main().then((bad) => { process.exitCode = bad ? 1 : 0; console.log(bad ? bad + " problems" : "console clean, no network"); }, (e) => { console.error(e); process.exitCode = 1; })
  .finally(() => { chrome.kill("SIGTERM"); chrome.on("exit", () => fs.rmSync(profile, { recursive: true, force: true })); });
