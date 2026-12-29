"use strict";
/* Deterministic captures with headless Chrome over CDP, plus one run by real
   keyboard and pointer at 1440 and at 360 px. States come from
   window.CALITJA.* (not game UI). At 1920 px wide one pixel is one pixel of
   the reference frames.
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

/* the table of p2_08_54, typed in so that the comparison shows the same codes */
const TABLE = `C.newLock(0); "E9 55 1C 1C BD 55 BD 1C 1C BD 55 55 BD 55 1C 55 1C 55 BD 1C 1C 1C 1C 1C E9".split(" ").forEach((v, i) => { C.M.cells[Math.floor(i / 5)][i % 5].code = v; }); C.M.wanted[0].codes = ["1C", "BD"];`;
const lock = (more) => `C.setView("lock"); ${TABLE} ${more}; C.drawLock()`;
const memory = (t, layer, more = "") => `C.guide(""); C.seek(${t}); C.setLayer("${layer}"); C.E.tear = 0; ${more}; C.refresh()`;
const STATES = {   /* [part of the page, script, width] */
  "visual": [".stage.editor", memory(16.5, "visual", "C.look(.95, 0, 1.6, 0)")],
  "visual-start": [".stage.editor", memory(7.6, "visual", "C.E.run = 'play'; C.guide('Someone took the starter.')")],
  "visual-help": [".stage.editor", memory(35, "visual", "C.E.help = true")],
  "thermal": [".stage.editor", memory(23.5, "thermal", "C.look(0, -.08, 0, -.8)")],
  "audio": [".stage.editor", memory(16, "audio")],
  "data": [".stage.editor", memory(17, "visual", "C.look(1, 0, 2, 0); C.discover('screen'); C.guide(''); C.E.load = .63")],
  "camera": [".stage.editor", memory(17, "visual", "C.look(1, 0, 2, 0); C.discover('screen'); C.guide(''); C.E.load = 1")],
  "clues": [".stage.editor", memory(40, "audio", "C.discover('ring'); C.discover('phone'); C.E.list = true")],
  "playback": [".stage.editor", memory(27, "visual", "C.E.playback = true")],
  "end": [".stage.editor", memory(54, "visual")],
  "lock-hover": [".stage.lock", lock("C.M.at = { r: 0, c: 4 }")],
  "lock-column": [".stage.lock", lock("C.pick(0, 2); C.M.time = 27.62; C.M.at = { r: 1, c: 2 }")],
  "lock-open": [".stage.lock", lock("C.pick(0, 2); C.M.time = 26.85; C.pick(2, 2); C.step(1); C.step(2)")],
  "lock-shut": [".stage.lock", lock("C.pick(0, 0); C.M.time = 21.4; C.pick(1, 0); C.pick(1, 1); C.pick(0, 1); C.step(1); C.step(2)")],
  "lock-three": [".stage.lock", `C.setView("lock"); let s = 5; C.newLock(1, () => (s = (s * 73 + 41) % 1009) / 1009); C.M.walk.slice(0, 2).forEach(([r, c]) => C.pick(r, c)); C.drawLock()`],
  "page": [null, memory(16, "audio"), 1440],
  "phone": [null, memory(23.5, "thermal"), 360],
  "phone-data": [null, memory(17, "visual", "C.look(1, 0, 2, 0); C.discover('screen'); C.E.load = 1"), 360],
  "phone-help": [null, memory(17, "visual", "C.E.help = true"), 360],
  "phone-lock": [null, lock("C.pick(0, 2); C.M.at = { r: 1, c: 2 }"), 360],
  "phone-open": [null, lock("C.pick(0, 2); C.pick(2, 2); C.step(1); C.step(2)"), 360],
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
  const origin = `http://127.0.0.1:${server.address().port}`;
  const profile = fs.mkdtempSync("/tmp/capture-calitja-");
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
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(JSON.stringify(m.params.args));
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(m.params.entry.text + " " + m.params.entry.url);
      if (m.method === "Network.requestWillBeSent" && !/^(data:|about:)/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) problems.push("request to " + m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) { problems.push(r.exceptionDetails.exception?.description); console.log("page error: " + problems.at(-1)); }
      return r.result.value;
    };
    const open = async (width, reduce = false) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height: width < 640 ? 740 : width === 1920 ? 1200 : 860, deviceScaleFactor: width < 640 ? 2 : 1, mobile: width < 640 });
      await send("Page.navigate", { url: `${origin}/cyberpunk-braindance/` });
      for (let i = 0; i < 50 && !(await send("Runtime.evaluate", { expression: "document.readyState === 'complete' && !!window.CALITJA", returnByValue: true })).result.value; i++) await sleep(100);
      await run("Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(w + ' 20px Rajdhani'))).then(() => 0)"); await sleep(150);
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [panel, script, width = 1920] = STATES[name];
      await open(width);
      await run(`{ const C = window.CALITJA; C.freeze(); document.getElementById('veil').className = 'veil'; ${script}; document.getElementById('veil').className = 'veil'; if (!document.getElementById('editor').hidden) C.step(0); }`);
      await sleep(250);
      const box = await run(`(() => { const e = document.documentElement, r = ${panel ? `document.querySelector('${panel}').getBoundingClientRect()` : "{ x: 0, y: 0, width: innerWidth, height: e.scrollHeight }"};
        return { x: r.x, y: r.y, width: r.width, height: r.height, over: e.scrollWidth - innerWidth }; })()`);
      const { over, ...rect } = box;
      if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...rect, scale: 1 } });
      const file = path.join(outDir, `cap_${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(file, Math.round(box.width) + "x" + Math.round(box.height));
    }

    if (!wanted.length) {
      /* Real input: keys and pointer, with the loop running. */
      const key = async (type, k) => send("Input.dispatchKeyEvent", { type, key: k, code: k === " " ? "Space" : k.length === 1 ? "Key" + k.toUpperCase() : k, windowsVirtualKeyCode: { " ": 32, Enter: 13, ArrowDown: 40, ArrowRight: 39, F2: 113, F1: 112 }[k] || k.toUpperCase().charCodeAt(0), ...(type === "keyDown" && (k.length === 1 || k === "Enter") ? { text: k === "Enter" ? "\r" : k } : {}) });
      const tap = async (k) => { await key("keyDown", k); await key("keyUp", k); await sleep(60); };
      const spot = (selector) => run(`(() => { const e = document.querySelector('${selector}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      const mouse = (type, p) => send("Input.dispatchMouseEvent", { type, button: type === "mouseMoved" ? "none" : "left", clickCount: 1, ...p });
      const click = async (selector, wait = 0) => { const p = await spot(selector); await mouse("mouseMoved", p); await mouse("mousePressed", p); await sleep(wait); await mouse("mouseReleased", p); await sleep(80); };
      const now = () => run("({ t: CALITJA.E.t, run: CALITJA.E.run, layer: CALITJA.E.layer, found: [...CALITJA.E.found], yaw: CALITJA.E.cam.yaw, buffer: [...CALITJA.M.buffer], phase: CALITJA.M.phase, time: CALITJA.M.time })");
      const want = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) problems.push(what); };
      for (const [width, reduce] of [[1440, false], [360, true]]) {
        const tag = `${width} px${reduce ? ", reduced motion" : ""}: `;
        await open(width, reduce);
        await tap(" "); await sleep(1000);
        let s = await now();
        want(s.run === "play" && s.t > 0.7 && s.t < 1.6, tag + `Space plays at 1x (${s.t.toFixed(2)} s)`);
        await key("keyDown", "e"); await sleep(1000); await key("keyUp", "e");
        const f = await now();
        want(f.run === "pause" && f.t - s.t > 1.6 && f.t - s.t < 2.6, tag + `holding E goes forward at 2x (${(f.t - s.t).toFixed(2)} s)`);
        await click("[data-hold=rew]", 700);
        want((await now()).t < f.t - 0.6, tag + "holding the Rewind button goes back");
        await tap("l"); want((await now()).layer === "thermal", tag + "L changes the layer");
        await run("CALITJA.seek(24)"); await sleep(120);
        await click("#m-tray", 1900);
        want((await now()).found.includes("tray"), tag + "holding a marker scans it");
        await tap("l"); await run("CALITJA.seek(14)");
        await key("keyDown", "f"); await sleep(2600); await key("keyUp", "f");
        want((await now()).found.includes("phone"), tag + "holding F turns to a clue and scans it");
        const p = await spot("#view"), yaw = (await now()).yaw;
        await mouse("mousePressed", p); await mouse("mouseMoved", { x: p.x - 60, y: p.y, buttons: 1 }); await mouse("mouseReleased", { x: p.x - 60, y: p.y });
        want((await now()).yaw > yaw + 0.05, tag + "dragging looks around");
        await tap("F2"); await sleep(900);
        const [a, b] = await run("CALITJA.M.walk.map(([r, c]) => '#c' + r + c)");
        await click(a); await sleep(300);
        s = await now();
        want(s.buffer.length === 1 && s.time < 30, tag + "a click picks a code and starts the clock");
        for (let i = 0; i < 5; i++) { await tap("ArrowDown"); if (await run("'#c' + CALITJA.M.at.r + CALITJA.M.at.c") === b) break; }
        await tap("Enter"); await sleep(2600);
        want((await now()).phase === "done", tag + "Enter picks the second code and the lock opens");
        await click("#leave"); await sleep(300);
        want(await run("!document.getElementById('editor').hidden && /Do you have the jar/.test(document.getElementById('d-note').textContent)"), tag + "the open lock gives the message back to the editor");
        await click("#sound"); want(await run("document.getElementById('sound').getAttribute('aria-pressed')") === "true", tag + "sound turns on");
        if (!reduce) { const ms = await run("(() => { const a = performance.now(); for (let i = 0; i < 20; i++) CALITJA.draw(); return (performance.now() - a) / 20; })()"); console.log("     one picture takes " + ms.toFixed(1) + " ms"); }
      }
    }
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
main().catch((e) => { console.error(e); process.exit(1); });
