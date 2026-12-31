"use strict";
/* Captures with headless Chrome via CDP, then real use by keyboard and pointer.
   Still states come from window.LOOKOUT (not film UI).
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const CITY = "G.open('map'); G.toView('city'); G.map.target = [311, 132]; G.plot(); G.map.drawn = 1;";
/* name: [script, element] — no element means the whole page */
const STATES = {
  "login": ["G.toPhase('greet'); G.tick(.7); G.con.name = 5; G.toPhase('login'); G.con.dots = 4", "#screen"],
  "menu": ["G.toPhase('menu'); G.con.spin = .9", "#screen"],
  "plan": ["G.toPhase('plan'); G.con.t = 2.2", "#screen"],
  "bays": ["G.toPhase('bays'); G.con.play = false; G.con.at = 90", "#screen"],
  "optical": ["G.toPhase('door'); G.con.play = false; G.con.lens = 'optical'; G.con.at = 35", "#screen"],
  "thermo": ["G.toPhase('door'); G.con.play = false; G.con.lens = 'thermo'; G.con.at = 35", "#screen"],
  "city": [CITY, "#screen"],
  "globe": ["G.open('map'); G.toView('globe')", "#screen"],
  "bird": ["G.open('map'); G.toView('road'); G.map.speed = 127; G.map.gap = 328; G.map.along = 0", "#screen"],
  "junction": ["G.open('map'); G.toView('road'); G.map.speed = 132; G.map.gap = 10", "#screen"],
  "towers": ["G.open('map'); G.toView('towers'); G.map.along = .478", "#screen"],
  "scan-a": ["G.open('scan'); G.scan.play = false; G.scan.at = .5 / 1.66", "#screen"],
  "scan-b": ["G.open('scan'); G.scan.play = false; G.scan.at = 1.5 / 1.66", "#screen"],
  "scan-end": ["G.open('scan'); G.scan.play = false; G.scan.at = 1; G.scan.spots = 1", "#screen"],
  "keys-flat": ["G.open('keys')", ".board"],
  "keys-film": ["G.open('keys'); G.typing.film = true; G.refresh(); dispatchEvent(new Event('resize')); G.typing.on = true; G.typing.split = 1; G.typing.n = 240; for (const n of ['M2', 'M4', 'JOIN', 'LIFT', 'SPAN', 'CAST', 'B', 'O', 'C12']) G.light(G.KEYS.findIndex((k) => k.name === n), 9)", ".board"],
  "code": ["G.open('keys'); G.typing.n = 340", "#code"],
  "page": ["G.toPhase('menu')", null],
  "page-keys": ["G.open('keys'); G.typing.on = true; G.typing.split = 1; G.typing.n = 300; for (const n of ['V', 'T', 'SPAN', 'PEEL', 'I']) G.light(G.KEYS.findIndex((k) => k.name === n), 9)", null],
  "phone": ["G.toPhase('menu')", null],
  "phone-map": [CITY, null],
  "phone-keys": ["G.open('keys')", null],
};
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (file.endsWith(path.sep)) file += "index.html";
  fs.readFile(file, (err, data) => {
    res.writeHead(err ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(err ? "" : data);
  });
});

async function main() {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const profile = fs.mkdtempSync("/tmp/capture-lookout-");
  const chrome = spawn("google-chrome-stable", ["--headless=new", "--remote-debugging-port=0", "--hide-scrollbars", "--disable-gpu",
    "--no-first-run", "--user-data-dir=" + profile, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  try {
    const debug = await new Promise((resolve, reject) => {
      let text = "";
      chrome.stderr.on("data", (d) => { const m = /127\.0\.0\.1:(\d+)/.exec(text += d); if (m) resolve(m[1]); });
      setTimeout(() => reject(new Error("Chrome did not start")), 20000).unref();
    });
    const page = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json()).find((t) => t.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    const waiting = new Map(), problems = [];
    let id = 0;
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id) { waiting.get(m.id)(m.result); waiting.delete(m.id); }
      if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) problems.push(JSON.stringify(m.params.args));
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(m.params.entry.text + " " + m.params.entry.url);
      if (m.method === "Network.requestWillBeSent" && !m.params.request.url.startsWith(`http://127.0.0.1:${port}/`) && !m.params.request.url.startsWith("data:")) problems.push("request to " + m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) problems.push(r.exceptionDetails.exception?.description);
      return r.result.value;
    };
    const open = async (width, height, reduce) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: width < 800 ? 2 : 1, mobile: width < 800 });
      await send("Page.navigate", { url: `http://127.0.0.1:${port}/ghost-in-the-shell-1995/` });
      await sleep(700);
      const over = await run("document.documentElement.scrollWidth - innerWidth");
      if (over > 0) problems.push(`${width}: ${over} px of sideways scroll`);
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const phone = name.startsWith("phone"), [script, sel] = STATES[name], w = phone ? 360 : 1240, h = phone ? 740 : 860;
      await open(w, h, false);
      await run(`{ const G = window.LOOKOUT; G.still = true; ${script}; G.refresh(); G.draw(); }`);
      await sleep(150);
      const clip = sel ? await run(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`) : { x: 0, y: 0, width: w, height: h };
      const shot = await send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } });
      const file = path.join(outDir, `cap_${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(file, Math.round(clip.width) + "x" + Math.round(clip.height));
    }
    if (!wanted.length) await use({ send, run, open, problems });
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests");
    process.exitCode = problems.length ? 1 : 0;
  } finally {
    const gone = new Promise((r) => chrome.once("exit", r));
    chrome.kill("SIGTERM");
    await gone;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    server.close();
  }
}

/* The same visit by keyboard, by pointer, and at 360 px with reduced motion. */
async function use({ send, run, open, problems }) {
  const CODES = { Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, F1: 112, F2: 113, F3: 114, F4: 115, " ": 32 };
  const key = async (k) => {
    const p = { key: k, windowsVirtualKeyCode: CODES[k] || k.toUpperCase().charCodeAt(0), ...(k.length === 1 ? { text: k } : {}) };
    await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p });
  };
  const click = async (sel, fx = .5, fy = .5) => {
    const at = await run(`(() => { const e = ${sel}; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width * ${fx}, y: r.y + r.height * ${fy} }; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, ...at });
  };
  const button = (label) => click(`[...document.querySelectorAll('button')].find((b) => b.textContent.startsWith('${label}'))`);
  const until = async (what, test) => { const ok = await run(`new Promise((r) => { const end = performance.now() + 15000, w = () => { const G = LOOKOUT; if (${test}) r(true); else if (performance.now() > end) r(false); else setTimeout(w, 30); }; w(); })`); console.log(`  ${ok ? "ok" : "NO"}  ${what}`); if (!ok) problems.push(what); };
  const S = "document.querySelector('#screen')";
  for (const [name, width, reduce] of [["keyboard", 1240, false], ["pointer", 1240, false], ["360 px, reduced motion", 360, true]]) {
    await open(width, 800, reduce); console.log(name);
    const hand = name === "keyboard";
    await until("login", "G.con.phase === 'login'");
    if (hand) { for (const k of "wxyz") await key(k); await key("Enter"); } else await button("Type it for me");
    await until("menu", "G.con.phase === 'menu'");
    if (hand) await key("3"); else await click(S, 300 / 592, 156 / 320);
    await until("bays after the plan", "G.con.phase === 'bays'");
    await until("replay ends", "!G.con.play");
    if (hand) { await key("ArrowLeft"); await until("one second back", "G.con.at === 89"); } else { await click(S, .5, .5); await until("searched by pointer", "G.con.at === 45"); }
    await (hand ? key("F2") : button("Map"));
    await until("route drawn", "G.tab === 'map' && G.map.drawn === 1");
    const before = await run("LOOKOUT.map.target.join()");
    await (hand ? key("ArrowRight") : click(S, .7, .7));
    await until("target moved, new route", `G.map.target.join() !== '${before}' && G.map.drawn === 1`);
    await (hand ? key("Enter") : button("Send"));
    await until("unit arrived", "G.map.travel === 1");
    await (hand ? key("2") : button("Globe"));
    if (hand) { await key("Enter"); } else await click(S, 500 / 592, 235 / 320);
    await until("road", "G.map.view === 'road'");
    await (hand ? key(" ") : button("Close in"));
    await until("every lane closed", "G.map.gap <= 10");
    await (hand ? key("4") : button("Towers")); await until("towers", "G.map.view === 'towers' && G.map.along > .1");
    await (hand ? key("F3") : button("Scan")); await until("scan complete", "G.tab === 'scan' && G.scan.spots === 1");
    await (hand ? key("F4") : button("Keyboard"));
    if (hand) for (const k of "watch") await key(k); else await click("document.querySelector('#board')", (438 + 30 - 95) / 1200, ((455 + 20 - 105) * 1.25) / 760);
    await until(hand ? "keys lit" : "the key under the pointer lit", `G.typing.on && G.KEYS.find((k) => k.name === '${hand ? "H" : "R"}').lit > 0`);
    await until("split", "G.typing.split === 1");
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
