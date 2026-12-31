"use strict";
/* Captures with headless Chrome via CDP, one browser for all states, plus one
   real run by keyboard and one by pointer. States come from window.SAFFRON.*
   (not film UI). The picture is exactly 1920 x 808, like the frames.
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const STATES = {
  "idle": "1",
  "far": "C.show(C.framesTo(47580))",
  "middle": "C.show(C.framesTo(35610))",
  "closing": "C.show(C.framesTo(21110))",
  "near": "C.show(C.framesTo(9850))",
  "wall-far": "C.show(C.framesTo(1110))",
  "wall": "C.show(C.framesTo(460))",
  "wall-near": "C.show(5)",
  "cross": "C.show(0, 1)",
  "mark": "C.show(0, 9)",
  "hit": "C.run(); C.advance(C.G.startN + 5); C.fire(); C.advance(60); C.draw()",
  "short": "C.run(); C.advance(C.G.startN - 40); C.fire(); C.advance(5); C.hold(); C.draw()",
  "off": "C.run(); C.display(); C.hold()",
  "phone-idle": "1",
  "phone-middle": "C.show(C.framesTo(21110))",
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
  const port = server.address().port;
  const profile = fs.mkdtempSync("/tmp/capture-saffron-");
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
        ? { width: 360, height: 740, deviceScaleFactor: 2, mobile: true } : { width: 1920, height: 1000, deviceScaleFactor: 1, mobile: false });
      await send("Page.navigate", { url: `http://127.0.0.1:${port}/star-wars-targeting-computer/` });
      await sleep(400);
    };
    for (const d of ["Page", "Runtime", "Log"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const phone = name.startsWith("phone");
      await open(phone, false);
      await run(`{ const C = window.SAFFRON; ${STATES[name]}; }`);
      await sleep(150);
      const box = await run("(() => { const r = document.querySelector('.shot').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, over: document.documentElement.scrollWidth - innerWidth }; })()");
      if (box.over > 0) problems.push(`${name}: ${box.over} px of sideways scroll`);
      const { over, ...rect } = box;
      const shot = await send("Page.captureScreenshot", { format: "png", clip: phone ? { x: 0, y: 0, width: 360, height: 740, scale: 1 } : { ...rect, scale: 1 } });
      const file = path.join(outDir, `cap_${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(file, Math.round(box.width) + "x" + Math.round(box.height));
    }

    /* Real runs: the near start takes about four seconds to reach zero. */
    const key = async (k, code) => {
      const p = { key: k, code, windowsVirtualKeyCode: k === "Enter" ? 13 : k.charCodeAt(0), text: k === "Enter" ? "\r" : k };
      await send("Input.dispatchKeyEvent", { type: "keyDown", ...p });
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...p });
    };
    const zero = "new Promise((r) => { const w = () => SAFFRON.G.phase === 'lock' ? r(1) : requestAnimationFrame(w); w(); })";
    const end = "new Promise((r) => { const w = () => SAFFRON.G.phase === 'over' ? r(SAFFRON.G.result + ' | ' + document.getElementById('status').textContent) : requestAnimationFrame(w); w(); })";
    for (const [name, phone, reduce] of [["keyboard", false, false], ["pointer", false, false], ["touch size, reduced motion", true, true]]) {
      await open(phone, reduce);
      const at = await run("(() => { const r = document.getElementById('glass').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()");
      const press = async () => {
        await send("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, ...at });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, ...at });
      };
      await key("3", "Digit3");
      if (name === "keyboard") await key("Enter", "Enter"); else await press();
      const began = Date.now();
      await run(zero);
      const took = Date.now() - began;
      if (name === "keyboard") await key(" ", "Space"); else await press();
      const text = await run(end);
      console.log(`${name}: zero after ${took} ms, ${text}`);
      if (!text.startsWith("hit")) problems.push(`${name}: expected a hit`);
      if (Math.abs(took - 4200) > 500) problems.push(`${name}: run took ${took} ms`);
    }
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors");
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
