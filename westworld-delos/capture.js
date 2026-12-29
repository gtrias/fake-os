"use strict";
/* Captures with headless Chrome via CDP, one browser for all states, plus real
   runs by keyboard and by pointer. States come from window.ARGILA.* (not film
   UI). A picture is the element of the page, at two device pixels each.
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const STATES = {   /* [element, script, width] */
  "tablet": [".tablet", ""],
  "tablet-radar": [".tablet", "act('radar')"],
  "tablet-change": [".tablet", "for (let i = 0; i < 10; i++) act('more')"],
  "tablet-confirm": [".tablet", "S.draft[S.sel] = 19; act('upload')"],
  "hand-map": [".handset", "act('locate')"],
  "hand-menu": [".handset", "act('locate'); act('hand:mark')"],
  "hand-ring": [".handset", "act('locate'); act('hand:mark'); act('hand:menu:0')"],
  "hand-weak": [".handset", "act('locate'); act('hand:mark'); act('hand:menu:0'); step(2300); step(4100)"],
  "hand-ground": [".handset", "act('locate'); act('hand:ground')"],
  "room": [".room", "act('view:room')"],
  "room-near": [".room", "S.room.close = 1; S.room.near = true; act('view:room')"],
  "room-night": [".room", "S.room.hour = 1; S.room.lamps[1] = S.room.lamps[7] = true; act('view:room')"],
  "desk": [".desk", "act('view:room')"],
  "page": [null, ""],
  "phone": [null, "", 360],
  "phone-radar": [null, "act('radar')", 360],
  "phone-hand": [null, "act('locate')", 360],
  "phone-room": [null, "act('view:room')", 360],
};
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (file.endsWith(path.sep)) file += "index.html";
  fs.readFile(file, (err, data) => { res.writeHead(err ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); res.end(err ? "" : data); });
});

async function main() {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const profile = fs.mkdtempSync("/tmp/capture-argila-");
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
      if (m.id) { waiting.get(m.id)(m.result || {}); waiting.delete(m.id); }
      if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && /error|warning/.test(m.params.type)) problems.push(JSON.stringify(m.params.args));
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(m.params.entry.text + " " + m.params.entry.url);
      if (m.method === "Network.requestWillBeSent" && !/^(data:|about:)/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) problems.push("request to " + m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) { problems.push(r.exceptionDetails.exception?.description); console.log("page error: " + problems.at(-1)); }
      return r.result?.value;
    };
    const open = async (width, reduce = false) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height: width < 640 ? 740 : 900, deviceScaleFactor: 2, mobile: width < 640 });
      await send("Page.navigate", { url: `${origin}/westworld-delos/` });
      for (let i = 0; i < 60 && !(await send("Runtime.evaluate", { expression: "document.readyState === 'complete' && !!window.ARGILA", returnByValue: true })).result?.value; i++) await sleep(100);
      await run("document.fonts.ready.then(() => 1)"); await sleep(250);
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [element, script, width = 1400] = STATES[name];
      await open(width, true);
      await run(`{ const { S, act, step, hold, draw, redraw } = window.ARGILA; hold(); document.querySelector('.dock').style.position = 'static'; ${script}; S.shown = S.draft.slice(); redraw('all'); draw(); }`);
      await sleep(250);
      const box = await run(`(() => { const e = document.documentElement, r = ${element ? `document.querySelector('${element}').getBoundingClientRect()` : "{ x: 0, y: 0, width: innerWidth, height: e.scrollHeight }"}; return { x: r.x, y: r.y + ${element ? "scrollY" : 0}, width: r.width, height: r.height, over: e.scrollWidth - innerWidth }; })()`);
      const { over, ...rect } = box;
      if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...rect, scale: 1 } });
      const file = path.join(outDir, `cap_${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(file, Math.round(box.width) + "x" + Math.round(box.height));
    }
    if (!wanted.length) await runs({ open, run, send, problems });
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests");
    process.exitCode = problems.length ? 1 : 0;
  } finally {
    const gone = new Promise((r) => chrome.once("exit", r));
    chrome.kill("SIGTERM"); await gone;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    server.close();
  }
}

/* The main interaction with real input, wide by mouse and narrow with reduced motion. */
async function runs({ open, run, send, problems }) {
  const want = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) problems.push(what); };
  const key = async (k, vk) => { const p = { key: k, windowsVirtualKeyCode: vk, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
  const mouse = (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  const point = (sel, fx = .5, fy = .5) => run(`(() => { const e = document.querySelector('${sel}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width * ${fx}, r.y + r.height * ${fy}]; })()`);
  const click = async (sel, fx, fy) => { const [x, y] = await point(sel, fx, fy); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); await sleep(140); };
  const state = () => run("({ sel: ARGILA.NAMES[ARGILA.S.sel], v: ARGILA.S.draft[ARGILA.S.sel], saved: ARGILA.S.saved[ARGILA.S.who][ARGILA.S.sel], over: !!ARGILA.S.over, view: ARGILA.S.view, step: ARGILA.S.hand.step, hour: ARGILA.S.room.hour, who: ARGILA.S.who, said: document.getElementById('answer').textContent, focus: document.activeElement.id })");
  for (const [width, reduce] of [[1440, false], [360, true]]) {
    const tag = `${width} px${reduce ? ", reduced motion" : ""}: `;
    await open(width, reduce);
    const first = await state();
    for (let i = 0; i < 9; i++) await key("ArrowUp", 38);
    await sleep(200); let s = await state();
    want(s.v === first.v + 9 && s.saved === first.v, tag + "the arrows raise the trait and nothing is uploaded yet");
    await key("Enter", 13); await sleep(200); s = await state();
    want(s.saved === first.v + 9 && s.said !== first.said, tag + "Enter uploads and the answer changes");
    await key("z", 90); await key("z", 90); await sleep(200); s = await state();
    want(s.saved === first.v, tag + "Z undoes the upload");
    for (let i = 0; i < 15; i++) await key("ArrowUp", 38);
    await key("Enter", 13); await sleep(250); s = await state();
    want(s.over && s.saved === first.v && s.focus === "confirmNo", tag + "over 16 the upload waits, with the focus on Go back");
    await click("#confirm button:last-child"); s = await state();
    want(!s.over && s.saved > 16, tag + "the second confirmation uploads");
    const hit = await run("(() => { const e = document.getElementById('bars'); e.scrollIntoView({ block: 'center' }); const m = e.getScreenCTM(); return [m.a * 1080 + m.e, m.d * 790 + m.f, m.d * 660 + m.f]; })()");
    await mouse("mousePressed", hit[0], hit[1]); await mouse("mouseMoved", hit[0], hit[2]); await mouse("mouseReleased", hit[0], hit[2]); await sleep(200); s = await state();
    want(s.sel === "Quick mind" && s.v === 11, tag + `dragging the first column sets it (${s.sel} ${s.v})`);
    const w = await run("(() => { const e = document.getElementById('wheel'); e.scrollIntoView({ block: 'center' }); const m = e.getScreenCTM(), a = (4.74 + 6 * 20) * Math.PI / 180, p = (r) => [m.a * (483 + r * Math.sin(a)) + m.e, m.d * (547 - r * Math.cos(a)) + m.f]; return [ARGILA.NAMES[20], ARGILA.S.draft[20], ...p(360), ...p(405)]; })()");
    await mouse("mousePressed", w[2], w[3]); await mouse("mouseMoved", w[4], w[5]); await mouse("mouseReleased", w[4], w[5]); await sleep(200); s = await state();
    want(s.sel === w[0] && s.v === w[1] + 5, tag + `dragging a name outwards raises it (${s.sel} ${s.v})`);
    await click("#tab-field"); await click("#hand", .5, .3945); s = await state();
    want(s.view === "field" && s.step === "menu", tag + "touching the mark opens the menu");
    await click("#hand", .76, .4355); await sleep(2700); s = await state();
    want(s.step === "call", tag + "Call connects");
    await key("h", 72); await key("e", 69); await sleep(150); s = await state();
    want(s.step === "map", tag + "E hangs up");
    await click("#tab-room"); await sleep(300);
    const d = await run(`(() => { const e = document.getElementById('desk'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); const n = matchMedia('(max-width: 760px)').matches; const f = (x, y) => { const row = n ? Math.floor(x / 566.6) : 0; return n ? [r.x + (x - row * 566.6) / 567 * r.width, r.y + (y + row * 302) / 906 * r.height] : [r.x + x / 1700 * r.width, r.y + y / 302 * r.height]; }; return [...f(960, 176), ...f(901, 150)]; })()`);
    await mouse("mousePressed", d[0], d[1]); await mouse("mouseReleased", d[0], d[1]); await sleep(150);
    await mouse("mousePressed", d[2], d[3]); await mouse("mouseReleased", d[2], d[3]); await sleep(150); s = await state();
    want(s.who === 2 && s.hour === 6, tag + `the console follows a person and sets the hour (${s.who}, ${s.hour})`);
    await key("Enter", 13); await sleep(200);
    want((await state()).view === "profile", tag + "Enter opens the profile");
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
