"use strict";
/* Captures with one headless Chrome via CDP (native Node WebSocket).
   The page clock is frozen and moved with the window.GARBELL.* hooks, so
   every capture is exact. Prints any console error and any request that
   leaves the page folder. Serve the repo first:
     python3 -m http.server 8731
   Usage: node severance-mdr/capture.js <out dir> [state ...] */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const PORT = 9222 + Math.floor(Math.random() * 400);
const URL_BASE = "http://127.0.0.1:8731/severance-mdr/";
const [,, outDir, ...only] = process.argv;
if (!outDir) { console.error("usage: capture.js <out dir> [state ...]"); process.exit(2); }

/* the sheet and the found group of SC 0:50–0:56: rows of 2, 4 and 4 digits,
   the arrow at the right end, box 01 */
const FILM = `G.openFile(11); G.zoom(1); S.cam={c:-0.94,r:-0.95};
  S.groups=[{cells:[[7,2],[8,2],[7,3],[8,3],[9,3],[10,3],[7,4],[8,4],[9,4],[10,4]].map(([c,r])=>({c,r})),bin:0,heat:1,hot:true}];
  S.cursor={x:G.cellX(10)+8,y:G.cellY(3)+40}; G.step(400);`;
const GROUP = "G.openFile(11); G.nextGroup(); G.step(400);";

const STATES = {
  index: { tube: true, js: "G.setView('index')" },
  "index-flip": { tube: true, js: "S.flip={at:S.t,from:11,to:12,dir:1}; G.step(80)" },
  monitor: { js: "G.openFile(11); S.groups=[]; G.step(700)" },
  grid: { tube: true, js: "G.openFile(11); S.groups=[]; G.step(700)" },
  group: { tube: true, js: FILM },
  drop: { tube: true, js: FILM + "G.sendGroup(); G.step(560)" },
  popup: { tube: true, js: "S.file=11; G.openFile(11); G.zoom(1); G.setView('done'); G.step(600)" },
  dissolve: { tube: true, js: "G.openFile(11); G.zoom(1); G.setView('done'); G.step(600); G.setView('reward'); G.step(1050)" },
  "reward-climb": { tube: true, js: "G.setView('reward'); G.step(3300)" },
  reward: { tube: true, js: "G.setView('reward'); G.step(8800)" },
  "reward-flight": { tube: true, js: "G.setView('reward'); G.step(13200)" },
  "narrow-index": { narrow: true, js: "G.setView('index')" },
  "narrow-grid": { narrow: true, js: GROUP },
  "narrow-popup": { narrow: true, js: "G.setView('done'); G.step(600)" },
  "narrow-reward": { narrow: true, js: "G.setView('reward'); G.step(8800)" },
};

const profile = "/tmp/capture-garbell-" + PORT;
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars",
  "--disable-gpu", "--no-first-run", "--user-data-dir=" + profile, "about:blank",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try {
      page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === "page");
    } catch { /* not ready yet */ }
    if (!page) await sleep(250);
  }
  if (!page) throw new Error("CDP endpoint not responding");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pending = new Map();
  let id = 0, errors = 0;
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === "Runtime.exceptionThrown" || (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
      || (m.method === "Log.entryAdded" && m.params.entry.level === "error")) {
      errors++;
      console.error("CONSOLE", JSON.stringify(m.params).slice(0, 600));
    }
    if (m.method === "Network.requestWillBeSent") {
      const u = m.params.request.url;
      if (!u.startsWith(URL_BASE) && !u.startsWith("data:")) { errors++; console.error("REQUEST", u); }
    }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    pending.set(++id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await new Promise((r) => { ws.onopen = r; });
  for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) { errors++; console.error(JSON.stringify(r.result.exceptionDetails).slice(0, 600)); }
    return r.result.result && r.result.result.value;
  };

  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, st] of Object.entries(STATES)) {
    if (only.length && !only.includes(name)) continue;
    await send("Emulation.setDeviceMetricsOverride", st.narrow
      ? { width: 360, height: 740, deviceScaleFactor: 2, mobile: true }
      : { width: 1280, height: 960, deviceScaleFactor: st.tube ? 2 : 1.25, mobile: false });
    await send("Page.navigate", { url: URL_BASE });
    await sleep(900);
    await run(`{const G=GARBELL,S=G.state; G.frozen=true; ${st.js}; G.draw();} 0`);
    const clip = st.tube ? await run(`(()=>{const b=document.getElementById("screen").getBoundingClientRect();
      return {x:b.x,y:b.y,width:b.width,height:b.height,scale:1}})()`) : undefined;
    const wide = await run("document.documentElement.scrollWidth > innerWidth");
    if (wide) { errors++; console.error(name + ": horizontal overflow"); }
    const shot = await send("Page.captureScreenshot", { format: "png", clip });
    fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(shot.result.data, "base64"));
    console.log("wrote cap_" + name);
  }
  console.log(errors ? `${errors} errors` : "no console errors, no outside requests");
  process.exitCode = errors ? 1 : 0;
  ws.close();
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => { chrome.kill("SIGTERM"); setTimeout(() => { fs.rmSync(profile, { recursive: true, force: true }); process.exit(); }, 400); });
