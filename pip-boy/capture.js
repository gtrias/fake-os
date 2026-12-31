"use strict";
/* Captures for compare/ with one headless Chrome over CDP, no server needed.
   Usage: node pip-boy/capture.js <out-dir> [state ...]
   Prints every console message and exception of the page; exits 1 if any. */
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const out = process.argv[2], wanted = process.argv.slice(3);
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const URL_ = "file://" + path.join(__dirname, "index.html");
const PORT = 9300 + Math.floor(Math.random() * 300);
const profile = fs.mkdtempSync("/tmp/capture-brassard-");

/* [viewport w, h, bare, script] — bare states are the size of the straightened frame,
   full-* are a desktop window and narrow-* a 360 px phone */
const B = (tab, sub, sel = 0) => `S.model='B';S.tab.B='${tab}';${sub ? `S.sub.${tab}='${sub}';` : ""}S.sel['B${tab}${sub || tab}']=${sel};`;
const A = (tab, sub, sel = 0) => `S.model='A';S.tab.A='${tab}';S.sub['${tab === "DATA" ? "DATA_A" : tab}']='${sub}';S.sel['A${tab}${sub}']=${sel};`;
const SCREENS = {
  bStatus: B("STAT", "STATUS"), bAptitude: B("STAT", "APTITUDE"), bKnacks: B("STAT", "KNACKS"), bWeapons: B("INV", "WEAPONS", 2), bApparel: B("INV", "APPAREL"), bAid: B("INV", "AID", 2),
  bJunk: B("INV", "JUNK", 2), bParts: "S.parts=true;" + B("INV", "JUNK"), bQuests: B("DATA", "QUESTS"), bWorkshops: B("DATA", "WORKSHOPS"), bStats: B("DATA", "STATS"),
  bMap: B("MAP") + "S.map.x=1000;S.map.y=700;", bMapWest: B("MAP") + "S.map.x=440;S.map.y=640;S.map.z=1.1;", bLocal: "S.map.local=true;" + B("MAP"), bRadio: B("RADIO", "", 1), bBoot: B("STAT", "STATUS") + "S.boot=6.8;", bStream: B("STAT", "STATUS") + "S.boot=1;", bFigure: B("STAT", "STATUS") + "S.boot=BRASSARD.FIN-1;",
  aStatus: A("STATS", "Status"), aTox: A("STATS", "Status", 1), aAptitudes: A("STATS", "Aptitudes"), aSkills: A("STATS", "Skills"), aGeneral: A("STATS", "General"), aAid: "S.theme='amber';" + A("ITEMS", "Aid", 5), aWeapons: A("ITEMS", "Weapons"),
  aWorld: A("DATA", "World Map"), aLocal: A("DATA", "Local Map"), aNotes: A("DATA", "Notes"),
};
const STATES = { caseA: [1280, 720, 0, `document.body.classList.add("only");const S=BRASSARD.S;S.boot=null;${SCREENS.aStatus}BRASSARD.render()`], caseB: [1280, 720, 0, `document.body.classList.add("only");const S=BRASSARD.S;S.boot=null;${SCREENS.bAptitude}BRASSARD.render()`] };
for (const [k, s] of Object.entries(SCREENS)) {
  const js = `const S=BRASSARD.S;S.boot=null;${s}BRASSARD.render()`;
  STATES[k] = k[0] === "a" ? [1280, 960, 1, js] : [1440, 1080, 1, js];
  STATES["full-" + k] = [1366, 860, 0, js];
  STATES["narrow-" + k] = [360, 740, 0, js];
}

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
    const r = await send("Runtime.evaluate", { returnByValue: true, expression: `(()=>{${bare ? "document.body.classList.add('bare');" : ""}${script};window.dispatchEvent(new Event("resize"));return [document.documentElement.scrollWidth,document.documentElement.scrollHeight]})()` });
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
  .finally(() => { chrome.kill("SIGTERM"); chrome.on("exit", () => fs.rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 })); });
