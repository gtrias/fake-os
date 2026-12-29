"use strict";
/* Captures with headless Chrome via CDP, then real runs by keyboard and by
   pointer. Fails on console errors, outside requests or sideways scroll.
   Usage: node capture.js <out-dir> */
const { spawn } = require("node:child_process");
const fs = require("node:fs"), http = require("node:http"), path = require("node:path");
const ROOT = path.join(__dirname, ".."), outDir = process.argv[2];
if (!outDir) { console.error("usage: capture.js <out-dir>"); process.exit(2); }

const STILL = "G.pose(1678130, { clean: 3, length: 96 });";     /* the figures of the still, 00:27:58:13 */
const SHOTS = {   /* [element or null for the page, script, width] */
  screen: [".screen", STILL, 1500],
  laptop: [".laptop", STILL, 1500],
  first: [null, "", 1100],
  marked: [".screen", "G.pose(90000, { clean: 3, length: 72, marks: [96, 84, 72], wave: true, ruler: true });", 1500],
  rolled: [".screen", "G.pose(0, { clean: 3, length: 96, shade: true });", 1500],
  zero: [".screen", "G.pose(0, { clean: 3, length: 72, marks: [96, 84, 72] });", 1500],
  table: ["#table", "G.act('view2');", 1500],
  lines: ["#lines", "G.act('view3');", 1500],
  phone1: [null, STILL, 360], phone2: [null, "G.act('view2');", 360], phone3: [null, "G.act('view3');", 360],
};
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (file.endsWith(path.sep)) file += "index.html";
  fs.readFile(file, (err, data) => { res.writeHead(err ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); res.end(err ? "" : data); });
});

async function main() {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}`, profile = fs.mkdtempSync("/tmp/capture-minva-");
  const chrome = spawn("google-chrome-stable", ["--headless=new", "--remote-debugging-port=0", "--hide-scrollbars", "--disable-gpu", "--no-first-run", "--user-data-dir=" + profile, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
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
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(JSON.stringify(m.params.args));
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(m.params.entry.text);
      if (m.method === "Network.requestWillBeSent" && !/^(data:|about:)/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) problems.push("request to " + m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) problems.push(r.exceptionDetails.exception?.description);
      return r.result.value;
    };
    const open = async (width, reduce = false) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height: width < 640 ? 740 : 950, deviceScaleFactor: 2, mobile: width < 640 });
      await send("Page.navigate", { url: `${origin}/id4-virus-upload/` });
      for (let i = 0; i < 50 && !(await send("Runtime.evaluate", { expression: "document.readyState === 'complete' && !!window.MINVA", returnByValue: true })).result.value; i++) await sleep(100);
      await sleep(150);
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });
    for (const [name, [panel, script, width]] of Object.entries(SHOTS)) {
      await open(width);
      await run(`{ const G = window.MINVA; ${script} }`);
      await sleep(100);
      const { over, ...rect } = await run(`(() => { const e = document.documentElement, r = ${panel ? `document.querySelector('${panel}').getBoundingClientRect()` : "{ x: 0, y: 0, width: innerWidth, height: e.scrollHeight }"}; return { x: r.x, y: r.y, width: r.width, height: r.height, over: e.scrollWidth - innerWidth }; })()`);
      if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...rect, scale: 1 } });
      fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(shot.data, "base64"));
    }

    const VK = { ArrowLeft: 37, ArrowRight: 39, ArrowUp: 38, ArrowDown: 40, Enter: 13, F1: 112, F2: 113, F3: 114 };
    const key = async (k, times = 1) => {
      const p = { key: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0), ...(k.length === 1 ? { text: k } : {}) };
      for (let i = 0; i < times; i++) { await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); }
    };
    const mouse = (type, p) => send("Input.dispatchMouseEvent", { type, button: "left", buttons: 1, clickCount: 1, ...p });
    const spot = (sel, fx = .5, fy = .5) => run(`(() => { const e = document.querySelector('${sel}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width * ${fx}, y: r.y + r.height * ${fy} }; })()`);
    const click = async (sel, fx, fy) => { const p = await spot(sel, fx, fy); await mouse("mousePressed", p); await mouse("mouseReleased", p); };
    const state = () => run("JSON.parse(JSON.stringify(MINVA.S))");
    const want = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) problems.push(what); };

    await open(1100);
    await key("c", 2); await key("ArrowLeft", 12); await key("m"); await key("ArrowLeft", 12); await key("m"); await key("ArrowLeft", 12); await key("m"); await key("s");
    let s = await state();
    want(s.clock === "run" && s.marks.join() === "96,84,72", "keyboard: three marks and the clock runs");
    await key("l"); await sleep(10600); s = await state();
    want(s.clock === "zero" && s.left === 0, "keyboard: ten seconds later it is at zero, in real time");
    await sleep(500);
    want((await state()).clock === "zero", "it stays there");

    await open(360, true);
    await click("#hits [data-do=clean]"); await click("#hits [data-do=clean]");
    for (const n of [96, 84, 72]) { await click("#length", (n - 60) / 60 * .94 + .03); await key("ArrowLeft", 0); const now = (await state()).length; for (let i = 0; i < Math.abs(now - n); i++) await click(`.deck [data-do=${now > n ? "shorter" : "longer"}]`); await click("#hits [data-do=mark]"); }
    await click("#hits [data-do=start]"); s = await state();
    want(s.clock === "run", "pointer, 360 px, reduced motion: palette and slider reach the clock");
    await click("#tab2"); await click("#table", 950 / 1280, 595 / 960); await click("#table", 950 / 1280, 595 / 960); s = await state();
    want(s.row === 9 && s.col === 6 && s.view === 1, "pointer: the marked cell opens on the laptop");
    await click("#tab3");
    const from = await spot("#lines", 138 / 1280, 20 / 960), to = await spot("#lines", 138 / 1280, 295 / 960);
    await mouse("mousePressed", from); await mouse("mouseMoved", to); await mouse("mouseReleased", to);
    want((await state()).dots[0] === 0, "pointer: a dot is dragged to the level");
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests, no sideways scroll");
    process.exitCode = problems.length ? 1 : 0;
  } finally {
    const gone = new Promise((r) => chrome.once("exit", r));
    chrome.kill("SIGTERM"); await gone;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    server.close();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
