"use strict";
/* Captures with headless Chrome via CDP, one browser for all states, plus real
   runs by keyboard and by pointer. States come from window.GARNET.* (not film
   UI). A picture is the page's own panel, at two device pixels each.
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const at = (mode, speed, more = "") => `Object.assign(S, { mode: '${mode}', speed: ${speed}, target: ${speed}, track: null }); ${more} G.freeze(`;
const STATES = {   /* [panel, script] */
  "voice-normal": [".voice", at("normal", 55) + "10, 18, 10)"],
  "voice-short": [".voice", at("normal", 55) + "6, 10, 6)"],
  "voice-pursuit": [".voice", at("pursuit", 159) + "8, 18, 8)"],
  "voice-cruise": [".voice", at("cruise", 54) + "0, 0, 0)"],
  "left-289": [".left", at("pursuit", 289, "S.boost = true;") + "0, 0, 0)"],
  "left-004": [".left", at("normal", 4) + "0, 0, 0)"],
  "compass-west": [".left", at("normal", 55, "S.heading = 'W';") + "0, 0, 0)"],
  "left-012": [".left", at("normal", 12) + "0, 0, 0)"],
  "left-off": [".left", "G.press('power'); G.hold()"],
  "aux-on": [".aux", at("pursuit", 4, "S.boost = S.brake = true;") + "0, 0, 0)"],
  "aux-off": [".aux", at("normal", 0) + "0, 0, 0)"],
  "monitor-status": [".monitor", at("normal", 0, "S.fault = true; G.show('status');") + "0, 0, 0)"],
  "monitor-status-good": [".monitor", at("normal", 0, "G.show('status');") + "0, 0, 0)"],
  "monitor-scan": [".monitor", at("normal", 0, "S.frame = 0; G.show('scan');") + "0, 0, 0)"],
  "monitor-wire": [".monitor", at("normal", 0, "S.frame = 0; G.show('wire');") + "0, 0, 0)"],
  "monitor-message": [".monitor", at("normal", 0, "G.show('message', ['HIGH SPEED MODE', 'ARMED']);") + "0, 0, 0)"],
  "monitor-fault": [".monitor", at("normal", 0, "G.show('fault');") + "0, 0, 0)"],
  "monitor-map": [".monitor", at("normal", 0, "G.show('map');") + "0, 0, 0)"],
  "page": [null, at("pursuit", 159, "G.show('scan');") + "8, 16, 10)"],
  "page-900": [null, at("normal", 55) + "8, 16, 10)", 900],
  "phone": [null, at("normal", 55) + "8, 16, 10)", 360],
  "phone-long": [null, at("pursuit", 159, "G.show('map');") + "8, 16, 10)", 360],
};
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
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
  const profile = fs.mkdtempSync("/tmp/capture-garnet-");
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
      await send("Emulation.setDeviceMetricsOverride", { width, height: width < 640 ? 740 : 900, deviceScaleFactor: 2, mobile: width < 640 });
      await send("Page.navigate", { url: `${origin}/kitt-dash/` });
      for (let i = 0; i < 50 && !(await send("Runtime.evaluate", { expression: "document.readyState === 'complete' && !!window.GARNET", returnByValue: true })).result.value; i++) await sleep(100);
      await sleep(150);
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [panel, script, width = 1500] = STATES[name];
      await open(width);
      await run(`{ const G = window.GARNET, S = G.S; ${script}; }`);
      await sleep(200);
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
      /* Real input: type a phrase, press keys, click the lamps. */
      const type = (text) => send("Input.insertText", { text });
      const key = async (k, code, vk) => {
        const p = { key: k, code, windowsVirtualKeyCode: vk, text: k === "Enter" ? "\r" : k };
        await send("Input.dispatchKeyEvent", { type: "keyDown", ...p });
        await send("Input.dispatchKeyEvent", { type: "keyUp", ...p });
      };
      const click = async (selector) => {
        const p = await run(`(() => { const e = document.querySelector('${selector}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
        for (const t of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: t, button: "left", clickCount: 1, ...p });
        await sleep(120);
      };
      const lit = "document.querySelectorAll('.bar.on').length", now = "({ mode: GARNET.S.mode, speed: GARNET.S.speed, screen: GARNET.S.screen, reply: document.getElementById('reply').textContent })";
      const want = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) problems.push(what); };
      for (const [width, reduce] of [[1440, false], [360, true]]) {
        const tag = `${width} px${reduce ? ", reduced motion" : ""}: `;
        await open(width, reduce);
        await key("/", "Slash", 191); await type("Where are we?"); await key("Enter", "Enter", 13);
        const seen = await run(`new Promise((r) => { const out = [], t = setInterval(() => { out.push(${lit}); if (out.length === 60) { clearInterval(t); r(out); } }, 25); })`);
        const changes = seen.filter((v, i) => i && v !== seen[i - 1]).length;
        want(Math.max(...seen) >= 12 && (reduce ? changes <= 5 : changes >= 12), `${tag}the bars move with a typed phrase (${changes} changes in 1.5 s)`);
        let s = await run(now);
        want(s.screen === "map" && /map/.test(s.reply), tag + "the reply and the monitor answer the phrase");
        await run("document.activeElement.blur()");
        await key("p", "KeyP", 80); await sleep(900);
        s = await run(now);
        want(s.mode === "pursuit" && s.speed > 5, tag + "P starts a pursuit and the speed climbs");
        await click("#tap1");
        want((await run(now)).mode === "cruise", tag + "a click on the lamp changes the mode");
        await click(".aux [data-do=brake]"); await sleep(500);
        want((await run(now)).speed === 0, tag + "the brake key stops the car");
        await click("#sound");
        want(await run("GARNET.S.sound") === true, tag + "sound turns on");
        await click("#power");
        want(await run(lit) === 0 && !(await run("document.querySelector('.scr.on')")), tag + "power turns the panel dark");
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
