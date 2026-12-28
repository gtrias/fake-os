"use strict";
/* Captures for compare/ with one headless Chrome over CDP, no server needed.
   Usage: node robocop-hud/capture.js <out-dir> [state ...]   (CALM=1: with reduced motion)
   Prints every console message and exception of the page; exits 1 if any. */
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const out = process.argv[2], wanted = process.argv.slice(3);
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const URL_ = "file://" + path.join(__dirname, "index.html");
const PORT = 9300 + Math.floor(Math.random() * 300);
const profile = fs.mkdtempSync("/tmp/capture-tinstar-");

/* [viewport w, h, bare, script] — bare states use the size of the film frame.
   go(n) runs n seconds by hand, so every capture falls on the same instant. */
const PRE = "const T=TINSTAR,s=T.st;T.freeze();const go=(n)=>{for(let i=0;i<n*24;i++)T.tick(1/24)};";
const mode = (m, n, more = "") => PRE + `T.setMode('${m}');${more};go(${n})`;
const boot = (name, t) => PRE + `T.setView('boot');T.goStage(T.STAGES.findIndex((x)=>x.name==='${name}'),false);s.boot.t=${t};T.redraw()`;
const station = (more) => PRE + `T.setView('station');${more};T.tick(0.001)`;
const EYES = [1920, 1032, 1], TUBE = [1240, 1010, 1];
const STATES = {
  targeting: [...EYES, mode("targeting", 2, "s.hand=true;s.penTo={x:521,y:497}")],
  targetingLock: [...EYES, mode("targeting", 2, "s.hand=true;s.penTo={x:603,y:426}") + ";T.setMode('targeting');s.lockAt=s.now-.3;s.t0=s.now-2;T.redraw()"],
  voice: [...EYES, mode("voice", 1, "s.speaker='tech';s.now=19.88;s.t0=19")],
  playback: [...EYES, mode("playback", 1.62)],
  orders: [...EYES, mode("orders", 2.1)],
  order4: [...EYES, mode("order4", 1.25)],
  arrest: [...EYES, mode("arrest", 1.25)],
  streetPlayback: [...EYES, mode("arrest", .1) + ";T.setMode('playback');go(1.25)"],
  violation: [...EYES, mode("violation", 1.25)],
  refusedBreak: [...EYES, mode("refused", .84)],
  snow: [...EYES, boot("Snow", 1)], bars: [...EYES, boot("Bars", .6)], blue: [...EYES, boot("Blue", 1)],
  grid: [...EYES, boot("Grid", .5)], gridWide: [...EYES, boot("Grid", 2.5)], lilac: [...EYES, boot("Lilac", 1.5)],
  bootShort: [...EYES, boot("Short list", 2.1)], bootLong: [...EYES, boot("Long list", 5.1)],
  entry: [...TUBE, station("T.plug();T.term.pick='prints'")],
  input: [...TUBE, station("T.page('input');T.term.t=.75")],
  search: [...TUBE, station("T.page('search');T.term.t=.7")],
  match: [...TUBE, station("T.page('match')")],
  file: [...TUBE, station("T.page('file','rap')")],
  friends: [...TUBE, station("T.page('file');T.term.file=2;T.termAct('friends')")],
  rap: [...TUBE, station("T.page('rap');T.term.row=1;T.term.drawn=''")],
};
for (const v of ["vision", "boot", "station"]) {
  STATES["full-" + v] = [1366, 860, 0, `TINSTAR.setView('${v}')`];
  STATES["narrow-" + v] = [360, 740, 0, `TINSTAR.setView('${v}')`];
}
for (const m of ["voice", "playback", "orders", "order4", "arrest", "violation"]) STATES["narrow-" + m] = [360, 740, 0, mode(m, 2)];
STATES["narrow-grid"] = [360, 740, 0, boot("Grid", .5)]; STATES["narrow-list"] = [360, 740, 0, boot("Long list", 5)]; STATES["narrow-file"] = [360, 740, 0, station("T.page('file')")];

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
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: process.env.CALM ? "reduce" : "no-preference" }] });
  for (const name of wanted.length ? wanted : Object.keys(STATES)) {
    const [w, h, bare, script] = STATES[name];
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: w < 500 ? 2 : 1, mobile: w < 500 });
    await send("Page.navigate", { url: URL_ });
    await sleep(500);
    const r = await send("Runtime.evaluate", { returnByValue: true, expression: `(()=>{${bare ? "document.body.classList.add('bare');" : ""}${script};return [document.documentElement.scrollWidth,document.documentElement.scrollHeight]})()` });
    if (r.exceptionDetails) { bad++; console.log("ERROR", name, r.exceptionDetails.exception.description); }
    await sleep(250);
    if (name === "entry") {                /* where the tube face is, to crop the comparisons */
      const box = await send("Runtime.evaluate", { returnByValue: true, expression: "(()=>{const r=document.getElementById('tube').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()" });
      fs.writeFileSync(path.join(out, "tube.json"), JSON.stringify(box.result.value));
    }
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: w < 500, ...(w < 500 ? { clip: { x: 0, y: 0, width: 360, height: r.result.value[1], scale: 1 } } : {}) });
    fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(shot.data, "base64"));
    console.log(name, "page", r.result.value?.join("x"));
  }
  ws.close();
  return bad;
}
main().then((bad) => { process.exitCode = bad ? 1 : 0; console.log(bad ? bad + " problems" : "console clean, no network"); }, (e) => { console.error(e); process.exitCode = 1; })
  .finally(() => { chrome.kill("SIGTERM"); chrome.on("exit", () => fs.rmSync(profile, { recursive: true, force: true })); });
