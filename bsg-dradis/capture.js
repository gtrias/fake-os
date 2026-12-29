"use strict";
/* Deterministic captures with headless Chrome via CDP (native Node
   WebSocket), same pattern as br2049-lapd/capture.js. Each screen has the width of its
   drawing, with prefers-reduced-motion so that nothing is
   caught mid-animation.
   Serve the repo first: python3 -m http.server 8741
   Usage: node capture.js <out-dir> [port]
          node capture.js --probe <width> <out.png> [port]
   Exits with 1 if the page logs an error or requests another origin. */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const K = "const k = (...a) => a.forEach((key) => window.dispatchEvent(new KeyboardEvent('keydown', { key }))); const go = (s) => PATROL.step(s);";
/* A watch kept well: every contact is asked and marked, every fire put out. */
const KEEP = "const keep = (s) => { for (let t = 0; t < s; t += 2) { go(2); const c = PATROL.game.contacts.find((x) => !x.mark); if (c) { PATROL.game.pick = c.id; k('1', 'q'); go(1.3); k(c.kind === 'ours' ? 'f' : 'h'); } PATROL.game.sections.forEach((x, i) => { if (x.burning === x.open) return; PATROL.game.section = i; k('3', 'k'); }); } };";
const JUMP = "keep(16); k('a'); keep(100); k('2', 'k', 'k', 'j');";
/* name: [box to capture, width, keys pressed before the shot] */
const STATES = {
  dome: ["radarScreen", 1200, "keep(10); go(9);"],
  fan: ["radarScreen", 1200, "keep(16); k('a'); go(9);"],
  clock: ["radarScreen", 1200, "keep(16); k('a'); go(15); k('2');"],
  post_out: ["keyPost", 520, "k('2');"],
  post_in: ["keyPost", 520, "keep(16); k('a', '2', 'k'); go(20); k('2')"],
  post_turned: ["keyPost", 520, "keep(16); k('a'); keep(100); k('2', 'k', 'k');"],
  plot_wide: ["plotScreen", 1290, JUMP + "PATROL.game.zoom = 0;"],
  plot_near: ["plotScreen", 1290, JUMP],
  plot_done: ["plotScreen", 1290, JUMP + "k('s', 's', 's', 'Enter');"],
  board: ["boardScreen", 1640, "k('3');"],
  board_fire: ["boardScreen", 1640, "keep(16); k('a'); go(29); k('3'); go(17);"],
  board_vent: ["boardScreen", 1640, "keep(16); k('a'); go(29); k('3', 'c'); go(5.2); k('k');"],
  plate: ["ventPlate", 1080, "k('3');"],
  plate_open: ["ventPlate", 1080, "keep(16); k('a'); go(29); k('3', 'k');"],
  walls: ["wallScreen", 900, "k('4');"],
  walls_down: ["wallScreen", 900, "keep(16); k('a', '4', 'l'); go(8);"],
};

const args = process.argv.slice(2);
const probe = args[0] === "--probe" ? { width: Number(args[1]), out: args[2] } : null;
const outDir = probe ? path.dirname(probe.out) : args[0];
const HTTP_PORT = Number(args[probe ? 3 : 1]) || 8741;
if (!outDir) { console.error("usage: capture.js <out-dir> [port]"); process.exit(2); }

const PORT = 9222 + Math.floor(Math.random() * 400);
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${PORT}`, "--hide-scrollbars", "--disable-gpu",
  "--no-first-run", "--user-data-dir=/tmp/capture-patrol-" + PORT, "about:blank",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      page = list.find((t) => t.type === "page");
    } catch { /* chrome still booting */ }
    if (!page) await sleep(250);
  }
  if (!page) throw new Error("CDP endpoint not responding");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const pending = new Map();
  const problems = [];
  const origin = `http://127.0.0.1:${HTTP_PORT}/`;
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(JSON.stringify(m.params.args));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
      problems.push(m.params.entry.text + " " + m.params.entry.url);
    }
    if (m.method === "Network.requestWillBeSent" && !/^data:/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) problems.push("request to " + m.params.request.url);
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    pending.set(++id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description);
    return r.result.result.value;
  };
  for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Emulation.setDeviceMetricsOverride", probe
    ? { width: probe.width, height: 740, deviceScaleFactor: 2, mobile: true }
    : { width: 2300, height: 1300, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: origin + "bsg-dradis/" });
  await sleep(700);

  if (!probe) fs.mkdirSync(outDir, { recursive: true });
  const shoot = async (file, clip) => {
    const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    if (!shot.result) throw new Error(file + ": " + shot.error.message + " " + JSON.stringify(clip));
    fs.writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  };
  const shots = [];
  for (const [name, [id, width, code]] of Object.entries(STATES)) {
    await run(`(() => { ${K} ${KEEP} k('n', '1'); PATROL.pause(true); ${code}; PATROL.draw(); })()`);
    if (probe) {
      await sleep(150);
      const m = await run("({ wide: document.documentElement.scrollWidth, tall: document.documentElement.scrollHeight })");
      if (m.wide > probe.width) problems.push(`${name}: ${m.wide} px wide`);
      await shoot(probe.out.replace(/\.png$/, `_${name}.png`));
      shots.push(name + " " + m.tall);
      continue;
    }
    await run(`(() => { const n = document.getElementById('${id}'); (n.closest('.monitor') ?? n).style.cssText += ';flex:none;width:auto;max-width:none'; n.style.cssText += ';flex:none;width:${width}px;max-width:none'; scrollTo(0, 0); })()`);
    await sleep(150);
    const clip = await run(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
    await shoot(path.join(outDir, name + ".png"), clip);
    await run(`document.querySelectorAll('.monitor, .glass, .post, .board, .plate').forEach((n) => { for (const p of ['flex', 'width', 'max-width']) n.style.removeProperty(p); })`);
    shots.push(name);
  }
  console.log(shots.length + " captures: " + shots.join(", "));
  ws.close();
  if (problems.length) { console.error("page problems:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("console clean, no requests to other origins");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => chrome.kill("SIGTERM"));
