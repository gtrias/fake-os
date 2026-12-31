"use strict";
/* Captures with headless Chrome via CDP, one browser for all states, plus one
   real visit by keyboard and one by touch-size pointer. States come from
   window.GALENA.* (not game UI). The picture is exactly 1280 x 896, four times
   the 320 x 224 of the game.
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

/* `at` freezes a call: contact, how it was made, turn, and ms into the turn. */
const at = (id, via, turn, ms, clock = 3000) => `G.S.made = {}; G.begin("${id}", "${via}"); G.go("call"); G.S.turn = ${turn}; G.S.turnT = ${ms}; G.S.clock = ${clock}`;
const STATES = {
  "s1-one-line": at("odile", "in", 1, 9000),
  "s1-three-lines": at("odile", "in", 2, 400),
  "s1-ptt": at("pau", "ptt", 2, 9000),
  "s1-memory": at("imma", "memory", 2, 400),
  "s1-magpie": at("magpie", "ptt", 0, 400),
  "s1-sare": at("sare", "in", 2, 9000),
  "s1-bruno": at("bruno", "in", 4, 700),
  "s1-teo": at("teo", "in", 2, 500),
  "s2-quiet": "G.S.next = 1e9",
  "s2-call": "G.S.next = 0; G.advance(1); G.S.alertT = 0",
  "s3-idle": "G.go('idle'); G.S.freq = 14327",
  "s3-tuning": "G.go('idle'); G.S.freq = 14318; G.S.lit = -1; G.S.litT = 0",
  "s3-calling": "G.go('idle'); G.S.freq = 14327; G.press('up'); G.S.t = 999",
  "s3-no-response": "G.S.freq = 14318; G.go('none')",
  "s4-memory": "G.go('idle'); G.press('down'); G.S.t = 999; G.S.memory.push('magpie')",
  "open-digits": "G.begin('odile', 'in'); G.S.t = 265",
  "open-panel": "G.begin('odile', 'in'); G.S.t = 900",
  "open-strip": "G.begin('odile', 'in'); G.S.t = 1990",
  "phone-s1": at("odile", "in", 2, 9000),
  "phone-s2": "G.S.next = 0; G.advance(1); G.S.alertT = 0",
  "phone-s4": "G.go('idle'); G.press('down'); G.S.t = 999",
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
  const profile = fs.mkdtempSync("/tmp/capture-galena-");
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
      if (m.method === "Network.requestWillBeSent" && !m.params.request.url.startsWith(origin) && !m.params.request.url.startsWith("data:")) problems.push("request to " + m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) problems.push(r.exceptionDetails.exception?.description);
      return r.result.value;
    };
    const open = async (phone, reduce) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", phone
        ? { width: 360, height: 740, deviceScaleFactor: 3, mobile: true } : { width: 1280, height: 1106, deviceScaleFactor: 1, mobile: false });
      await send("Page.navigate", { url: origin + "/mgs-codec/" });
      await sleep(300);
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const phone = name.startsWith("phone");
      await open(phone, false);
      /* stop the page's own clock, set the state, paint once */
      await run(`{ window.requestAnimationFrame = () => 0; const G = window.GALENA; ${STATES[name]}; G.draw(); }`);
      await sleep(60);
      await run(`{ const G = window.GALENA; ${STATES[name].includes("press") ? "" : STATES[name] + ";"} G.draw(); }`);
      const over = await run("document.documentElement.scrollWidth - innerWidth");
      if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const box = await run("(() => { const r = document.querySelector('.tube').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
      const shot = await send("Page.captureScreenshot", { format: "png", clip: phone ? { x: 0, y: 0, width: 360, height: 740, scale: 1 } : { ...box, scale: 1 } });
      const file = path.join(outDir, `cap_${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(file, `${box.width}x${box.height}`);
    }
    if (!wanted.length) {
      const key = async (k, hold = 0) => {
        const p = { key: k, code: k, windowsVirtualKeyCode: { Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, s: 83 }[k] };
        await send("Input.dispatchKeyEvent", { type: "keyDown", ...p });
        if (hold) await sleep(hold);
        await send("Input.dispatchKeyEvent", { type: "keyUp", ...p });
      };
      const tap = async (x, y) => {
        const p = await run(`(() => { const r = document.getElementById('screen').getBoundingClientRect(); return { x: r.x + ${x} / 320 * r.width, y: r.y + ${y} / 224 * r.height }; })()`);
        for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, ...p });
      };
      const until = (test) => run(`new Promise((r) => { const end = Date.now() + 9000, w = () => (${test}) ? r(true) : Date.now() > end ? r(false) : setTimeout(w, 20); w(); })`);
      const expect = async (label, test) => { if (!await until(test)) problems.push(`${label}: did not happen (${await run("GALENA.S.phase")})`); };
      for (const [name, phone, reduce] of [["keyboard", false, false], ["pointer, 360 px, reduced motion", true, true]]) {
        const act = phone
          ? { answer: () => tap(156, 55), next: () => tap(160, 160), memory: () => tap(159, 114), pick: () => tap(210, 140), right: () => tap(216, 73), ptt: () => tap(159, 35), exit: () => tap(159, 132) }
          : { answer: () => key("s"), next: () => key("Enter"), memory: () => key("ArrowDown"), pick: async () => { await key("ArrowRight"); await key("Enter"); }, right: () => key("ArrowRight"), ptt: () => key("ArrowUp"), exit: () => key("s") };
        await open(phone, reduce);
        const finish = async (end = "idle") => { for (let i = 0; i < 12 && await run(`!['${end}', 'leave'].includes(GALENA.S.phase)`); i++) { await act.next(); await sleep(reduce ? 60 : 330); } await expect(name + ": end of the call", `GALENA.S.phase === '${end}'`); };
        await expect(name + ": alert", "GALENA.S.alert");
        await act.answer(); await expect(name + ": answered", "GALENA.S.phase === 'call' && GALENA.S.via === 'in'"); await finish("field");
        if (phone) await run("document.getElementById('select').click()"); else await key("s");
        await expect(name + ": radio opened", "GALENA.S.phase === 'idle'");
        await act.memory(); await expect(name + ": memory", "GALENA.S.phase === 'memory'");
        await act.pick(); await expect(name + ": call from memory", "GALENA.S.phase === 'call' && GALENA.S.contact === 'imma'"); await finish();
        await act.right(); await expect(name + ": tuned", "GALENA.S.freq === 14403");
        await act.ptt(); await expect(name + ": no response", "GALENA.S.phase === 'none'"); await expect(name + ": dial", "GALENA.S.phase === 'idle'");
        await act.exit(); await expect(name + ": left the radio", "GALENA.S.phase === 'field'");
        console.log(name + ": visit done");
      }
    }
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no requests to other hosts");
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
