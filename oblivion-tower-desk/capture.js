"use strict";
/* Captures and real input with headless Chrome over CDP, no dependencies.
   node capture.js <out-dir> [state ...]   captures at 1280 px, motion reduced
   node capture.js --run [out-dir]         mouse, keys and touch on the real page
   Exits with 1 on a console error, a request to another origin or a failed run. */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const ON = "WATCHTOWER.power(true); WATCHTOWER.step(16);";
const STATES = {
  table: ["table", ON + "WATCHTOWER.S.linkTime = 75000; WATCHTOWER.step(16)", "table"],
  table_fallen: ["table", ON + "WATCHTOWER.fall(238); WATCHTOWER.S.cursor = [3, 2]; WATCHTOWER.drawCursor()", "table"],
  table_ring: ["table", ON + "WATCHTOWER.fall(238); WATCHTOWER.pick(WATCHTOWER.S.drones[0]); WATCHTOWER.carry(17, 17)", "table"],
  table_offline: ["table", ON + "WATCHTOWER.run('link'); WATCHTOWER.run('shore')", "table"],
  table_ship_cam: ["table", ON + "WATCHTOWER.feed('ship')", "table"],
  table_sky_cam: ["table", ON + "WATCHTOWER.feed('sky')", "table"],
  table_dark: ["table", "", "table"],
  ship_level: ["ship", "", "shipSvg"],
  ship_mark_white: ["ship", "WATCHTOWER.receive(311); Object.assign(WATCHTOWER.S.ship, { c: 31.36, r: 12.85, since: 400, hdg: 70, alt: 33649 }); WATCHTOWER.S.ship.spd = 330", "shipSvg"],
  ship_mark: ["ship", "WATCHTOWER.receive(311); Object.assign(WATCHTOWER.S.ship, { c: 31.36, r: 12.85, since: 5000, hdg: 70, alt: 33649 })", "shipSvg"],
  ship_turn: ["ship", "WATCHTOWER.receive(311); Object.assign(WATCHTOWER.S.ship, { since: 5000, hdg: 40 })", "shipSvg"],
  ship_storm: ["ship", "Object.assign(WATCHTOWER.S.ship, { c: 7, r: 12, hdg: 70, spd: 400, alt: 34000, auto: '' })", "shipSvg"],
  ship_home: ["ship", "Object.assign(WATCHTOWER.S.ship, { c: 26.76, r: 24.65, auto: 'home', hdg: 70, alt: 33649 })", "shipSvg"],
  drone_scan: ["drone", "WATCHTOWER.look(420, 300)", "droneSvg"],
  drone_analyzing: ["drone", "WATCHTOWER.look(620, 200); WATCHTOWER.run('analyze'); WATCHTOWER.S.eye.t = 900", "droneSvg"],
  drone_clear: ["drone", "WATCHTOWER.look(580, 224); WATCHTOWER.run('analyze'); WATCHTOWER.verdict()", "droneSvg"],
  drone_refused: ["drone", "WATCHTOWER.look(868, 340); WATCHTOWER.run('analyze'); WATCHTOWER.verdict()", "droneSvg"],
};

const args = process.argv.slice(2), running = args[0] === "--run";
const out = path.resolve(running ? args[1] || fs.mkdtempSync(path.join(os.tmpdir(), "watchtower-")) : args[0] || "");
if (!args.length) { console.error("usage: capture.js <out-dir> [state ...] | --run [out-dir]"); process.exit(2); }
const wanted = running ? [] : args.slice(1).length ? args.slice(1) : Object.keys(STATES);
const root = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((q, a) => {
    let file = path.join(root, decodeURIComponent(q.url.split("?")[0]));
    if (file.endsWith("/")) file += "index.html";
    fs.readFile(file, (err, data) => { a.writeHead(err ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); a.end(data); });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}/`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "watchtower-chrome-"));
  const chrome = spawn("google-chrome-stable", ["--headless=new", "--remote-debugging-port=0", "--hide-scrollbars", "--no-first-run", "--user-data-dir=" + profile, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const problems = [];
  try {
    const port = await new Promise((r, no) => { let s = ""; chrome.stderr.on("data", (d) => { s += d; const m = s.match(/ws:\/\/[^:]+:(\d+)/); if (m) r(m[1]); }); chrome.once("exit", () => no(new Error("chrome closed"))); });
    const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    let id = 0;
    const pending = new Map();
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id) { pending.get(m.id)(m); pending.delete(m.id); return; }
      if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description);
      if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) problems.push(JSON.stringify(m.params.args));
      if (m.method === "Log.entryAdded" && ["error", "warning"].includes(m.params.entry.level)) problems.push(m.params.entry.text + " " + (m.params.entry.url || ""));
      if (m.method === "Network.requestWillBeSent" && !/^data:/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) problems.push("request to " + m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description);
      return r.result.result.value;
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    const open = async (width, height, reduce, touch) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: !!touch });
      await send("Emulation.setTouchEmulationEnabled", { enabled: !!touch });
      await send("Page.navigate", { url: origin + "oblivion-tower-desk/" });
      await sleep(500);
      await run("document.fonts.ready.then(() => 1)");
    };
    const shoot = async (name, clip) => {
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
      fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(shot.result.data, "base64"));
    };
    for (const name of wanted) {
      const [view, code, what] = STATES[name];
      await open(1400, 1500, true);
      await run(`WATCHTOWER.go('${view}'); ${code}; (() => { const n = document.getElementById('${what}'); (n.closest('.screen') || n).style.cssText = 'width:1280px;max-width:none'; })()`);
      await sleep(620);
      await shoot(name, await run(`(() => { const r = document.getElementById('${what}').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()`));
    }

    if (running) {
      const want = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) problems.push(what); };
      const key = async (k, hold = 0) => {
        const p = { key: k, code: k, windowsVirtualKeyCode: { Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Escape: 27 }[k] || k.toUpperCase().charCodeAt(0) };
        await send("Input.dispatchKeyEvent", { type: "keyDown", ...p });
        if (hold) await sleep(hold);
        await send("Input.dispatchKeyEvent", { type: "keyUp", ...p });
      };
      const centre = (sel) => run(`(() => { const e = document.querySelector('${sel}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      const at = (c, r) => run(`(() => { const s = document.getElementById('mapSvg'), b = s.getBoundingClientRect(), [x, y, w, h] = s.getAttribute('viewBox').split(' ').map(Number); return { x: b.x + (gx(${c}) - x) / w * b.width, y: b.y + (gy(${r}) - y) / h * b.height }; })()`);
      const mouse = (type, p, buttons = 1) => send("Input.dispatchMouseEvent", { type, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: 1, ...p });
      const finger = (type, p) => send("Input.dispatchTouchEvent", { type, touchPoints: p ? [p] : [] });
      const click = async (sel) => { const p = await centre(sel); await mouse("mousePressed", p); await mouse("mouseReleased", p, 0); await sleep(120); };
      const now = () => run("({ view: WATCHTOWER.S.view, power: WATCHTOWER.S.power, ring: !!WATCHTOWER.S.ring, drone: WATCHTOWER.S.drones[0].state, said: WATCHTOWER.said()[0], site: WATCHTOWER.S.ship.site, phase: WATCHTOWER.S.eye.phase, cursor: WATCHTOWER.S.cursor.join() })");

      /* mouse, full motion */
      await open(1440, 900, false);
      await shoot("page_dark");
      await click("#glass");
      want((await now()).power === 1, "1440 mouse: a click on the glass switches the table on");
      await run("WATCHTOWER.fall(238)");
      const spot = await run("WATCHTOWER.S.drones[0]"), ship = await run("WATCHTOWER.S.ship");
      let p = await at(spot.c, spot.r);
      await mouse("mouseMoved", p, 0);
      await mouse("mousePressed", p);
      await sleep(100);
      want(!(await now()).ring, "no ring after 100 ms");
      await sleep(250);
      want((await now()).ring, "the ring appears while the button is held");
      const goal = await at(ship.c, ship.r);
      for (let i = 1; i <= 12; i++) { await mouse("mouseMoved", { x: p.x + (goal.x - p.x) * i / 12, y: p.y + (goal.y - p.y) * i / 12 }); await sleep(20); }
      await shoot("page_drag");
      await mouse("mouseReleased", goal, 0);
      want((await now()).drone === "known", "let go over the ship: coordinates sent");
      await sleep(1000);
      want((await now()).view === "ship", "the ship shows the mark");
      await click("#follow");
      for (let i = 0; i < 40 && !(await now()).site; i++) await sleep(500);
      want((await now()).site, "the auto-pilot reaches the drone");
      await click("#wake");
      await run("document.activeElement.blur()");
      p = await run("(() => { const b = document.getElementById('droneSvg').getBoundingClientRect(); return { x: b.x + b.width * 600 / 1280, y: b.y + b.height * 190 / 536 }; })()");
      await mouse("mouseMoved", p, 0); await mouse("mousePressed", p); await mouse("mouseReleased", p, 0);
      await sleep(1900);
      want((await now()).phase === "clear" && (await now()).drone === "patrol", "the drone knows the pilot and flies again");

      /* keyboard alone, reduced motion */
      await open(1440, 900, true);
      await key("Enter");
      await key("d");
      await key("Enter");
      want((await now()).ring, "keyboard: Enter picks up the coordinates");
      for (let i = 0; i < 4; i++) await key("ArrowRight");
      await key("ArrowDown"); await key("ArrowDown");
      want((await now()).cursor === "7,4", "arrows carry it to the cell of the ship");
      await key("Enter");
      await sleep(900);
      want((await now()).view === "ship", "Enter sends it");
      want(await run("getComputedStyle(document.querySelector('.map')).animationName") === "none", "reduced motion: no animation");
      const before = await run("WATCHTOWER.S.ship.hdg");
      await key("ArrowLeft", 400);
      want(await run("WATCHTOWER.S.ship.hdg") < before - 5, "arrows steer the ship");

      /* a finger at 360 px */
      await open(360, 740, true, true);
      await run("document.getElementById('glass').scrollIntoView({ block: 'center' })");
      p = await centre("#glass");
      await finger("touchStart", p); await finger("touchEnd"); await sleep(300);
      want((await now()).power === 1, "360 touch: the glass switches on");
      await run("WATCHTOWER.fall(238); WATCHTOWER.run('attend')");
      await run("document.getElementById('mapSvg').scrollIntoView({ block: 'center' })");
      p = await at(spot.c, spot.r);
      want(p.x > 0 && p.x < 360, "the fallen drone is inside the window of the map");
      await finger("touchStart", p); await sleep(350);
      want((await now()).ring, "holding a finger brings the ring");
      let last = p;
      for (let i = 1; i <= 24; i++) {                /* towards the ship; the map follows */
        const g2 = await at(ship.c, ship.r);
        last = { x: Math.min(350, last.x + (g2.x - last.x) * i / 24), y: last.y + (g2.y - last.y) * i / 24 };
        await finger("touchMove", last); await sleep(25);
      }
      await finger("touchEnd");
      want((await now()).drone === "known", "dragging a finger to the ship sends the coordinates");
      await sleep(900);
      for (const v of ["table", "ship", "drone"]) {
        await run(`WATCHTOWER.go('${v}')`);
        await sleep(150);
        want(await run("document.documentElement.scrollWidth <= innerWidth"), `360 px: ${v} does not overflow`);
        await run("scrollTo(0, 0)");
        await shoot("phone_" + v + "_full", await run("({ x: 0, y: 0, width: innerWidth, height: document.documentElement.scrollHeight })"));
      }
    }
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests");
    process.exitCode = problems.length ? 1 : 0;
  } catch (e) {
    if (problems.length) console.error("PROBLEMS:\n" + problems.join("\n"));
    throw e;
  } finally {
    const gone = new Promise((r) => chrome.once("exit", r));
    chrome.kill("SIGTERM");
    await gone;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    server.close();
  }
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
