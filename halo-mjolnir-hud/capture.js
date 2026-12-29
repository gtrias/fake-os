"use strict";
/* Captures with headless Chrome via CDP, plus real runs by keyboard and by
   pointer. States are set through window.SPROUT (not game UI).
   Usage: node halo-mjolnir-hud/capture.js <out-dir> [state ...] */
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const suit = (more) => `Object.assign(S.suit, { ${more} });`;
const lookAt = (yaw) => `S.me.yaw = ${yaw};`;
const blips = (list) => `S.blips = ${JSON.stringify(list.map(([px, py, tone, t]) => ({ px, py, tone, t })))}.map((b) => ({ x: S.me.x + (b.px - 154) / 80 * 15, z: S.me.z - (b.py - 948.5) / 80 * 15, tone: b.tone, t: b.t }));`;
const wake = (stage, t, more = "") => `R.openWake(); Object.assign(S.wake, { stage: '${stage}', t: ${t}, ${more} }); R.display();`;
const STATES = {   /* script, [width of the window, whole page] */
  "full": suit("jars: 4") + "S.suit.tools[0].spare = 600; S.blips = []; R.note('Taken: 175 rivets'); R.note('Taken: 2 jars');",
  "contacts": "S.suit.tools[0].spare = 240; S.clock = .72;" + blips([[166, 902, "ally", .1], [168, 906, "ally", .1], [171, 912, "ally", 0], [174, 917, "ally", 0], [167, 909, "ally", 0], [128, 949, "ally", .2], [137, 952, "ally", .5], [154, 948.5, "ally", .5], [132, 878, "foe", .8]]),
  "low": suit("shield: 3") + "S.suit.tools[0].mag = 6; S.suit.tools[0].spare = 600;",
  "half": "S.suit.tools[0].mag = 26; S.suit.tools[0].spare = 600;" + suit("shield: 2.2"),
  "layers": suit("shield: 2.78"),
  "part": suit("shield: .6"),
  "empty": suit("shield: 0, warn: true, health: 5"),
  "pins": suit("tool: 1, shield: .8") + "S.suit.tools[1].mag = 4; S.suit.tools[1].spare = 218;",
  "none": suit("jars: 0") + "S.suit.tools[0].spare = 0;",
  "wake1": wake("health", .5), "wake2": wake("health", 1.8), "wake4": wake("health", 2.6), "wake6": wake("health", 3.7), "wake8": wake("health", 5),
  "wakeShield": wake("shield", 1, "shield: .22, warn: true"), "wakeEmpty": wake("spark", 3, "shield: 0, warn: true, struck: true"), "wakeFull": wake("ready", 1, "shield: 1"),
  "wakeLook": wake("look", 1), "wakeAway": wake("look", 1, "look: 1") + "S.me.pitch = .6;",
  "page": ["", 1440, true], "phone": ["", 360, true], "phoneWake": [wake("look", 1), 360, true], "phoneAway": [wake("look", 1, "look: 1") + "S.me.pitch = .6;", 360, true],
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
  const origin = `http://127.0.0.1:${server.address().port}`, profile = fs.mkdtempSync("/tmp/capture-sprout-");
  const chrome = spawn("google-chrome-stable", ["--headless=new", "--remote-debugging-port=0", "--hide-scrollbars", "--disable-gpu", "--no-first-run", "--user-data-dir=" + profile, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  try {
    const debug = await new Promise((resolve, reject) => {
      let text = ""; chrome.stderr.on("data", (d) => { const m = /127\.0\.0\.1:(\d+)/.exec(text += d); if (m) resolve(m[1]); });
      setTimeout(() => reject(new Error("Chrome did not start")), 20000).unref();
    });
    const page = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json()).find((t) => t.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
    const waiting = new Map(), problems = []; let id = 0;
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id) { waiting.get(m.id)(m.result || {}); waiting.delete(m.id); }
      if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) problems.push(JSON.stringify(m.params.args));
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(m.params.entry.text + " " + m.params.entry.url);
      if (m.method === "Network.requestWillBeSent" && !/^(data:|about:)/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) problems.push("request to " + m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) { problems.push(r.exceptionDetails.exception?.description); console.log("page error: " + problems.at(-1)); }
      return r.result?.value;
    };
    const open = async (width, height, scale, reduce = false) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: width < 640 });
      await send("Page.navigate", { url: `${origin}/halo-mjolnir-hud/` });
      for (let i = 0; i < 50 && !(await send("Runtime.evaluate", { expression: "document.readyState === 'complete' && !!window.SPROUT", returnByValue: true })).result?.value; i++) await sleep(100);
      await sleep(150);
    };
    for (const d of ["Page", "Runtime", "Log", "Network"]) await send(d + ".enable");
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [script, width = 1920, whole = false] = [].concat(STATES[name]);
      await open(width, whole ? (width < 640 ? 740 : 900) : 1400, whole ? 2 : 1, !whole);
      await run(`{ const R = window.SPROUT, S = R.S; S.frozen = true; ${script} R.display(); if (S.view === 'field') { R.track(0); if (${name === "contacts"}) { R.wave(56, 1); } else if (${!whole}) R.wave(56, 0); } R.paint(); }`);
      await sleep(whole ? 300 : 120);
      const box = await run(`(() => { const e = document.documentElement, r = ${whole ? "{ x: 0, y: 0, width: innerWidth, height: e.scrollHeight }" : "document.getElementById('stage').getBoundingClientRect()"}; return { x: r.x, y: r.y, width: r.width, height: r.height, over: e.scrollWidth - innerWidth }; })()`);
      const { over, ...rect } = box; if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...rect, scale: 1 } });
      fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(shot.data, "base64")); console.log(name, Math.round(rect.width) + "x" + Math.round(rect.height));
    }

    if (!wanted.length) {      /* real input on a wide and a narrow window */
      const keyEvent = (type, k, code, vk) => send("Input.dispatchKeyEvent", { type, key: k, code, windowsVirtualKeyCode: vk, ...(type === "keyDown" && k.length === 1 ? { text: k } : {}) });
      const hold = async (k, code, vk, ms) => { await keyEvent("keyDown", k, code, vk); await sleep(ms); await keyEvent("keyUp", k, code, vk); };
      const mouse = (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
      const at = (selector) => run(`(() => { const e = document.querySelector('${selector}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; })()`);
      const click = async (selector, ms = 30) => { const p = await at(selector); await mouse("mousePressed", p.x, p.y); await sleep(ms); await mouse("mouseReleased", p.x, p.y); await sleep(60); };
      const get = (e) => run(`(() => { const S = SPROUT.S; return ${e}; })()`), until = async (e, ms) => { for (let t = 0; t < ms; t += 50) { if (await get(e)) return true; await sleep(50); } return false; };
      const holdUntil = async (k, code, vk, e) => { await keyEvent('keyDown', k, code, vk); const ok = await until(e, 8000); await keyEvent('keyUp', k, code, vk); return ok; };
      const want = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) problems.push(what); };
      for (const [width, reduce] of [[1440, false], [360, true]]) {
        const tag = `${width} px${reduce ? ", reduced motion" : ""}: `;
        await open(width, width < 640 ? 740 : 900, 1, reduce);
        await run("SPROUT.S.world.strays.forEach((o) => { o.next = 1e9; })");      /* quiet strays, so the count is exact */
        await holdUntil(" ", "Space", 32, "S.suit.tools[0].mag <= 50");
        const left = await get("S.suit.tools[0].mag"); want(left >= 30 && left <= 50, `${tag}Space fires; ${left} of 60 left`);
        want(await run("document.getElementById('left').getAttribute('d').split('M').length - 1") === left, tag + "the drawn rounds agree");
        await hold("r", "KeyR", 82, 30); want(await until("S.suit.tools[0].mag === 60", 15000), tag + "R refills");
        want(await holdUntil("w", "KeyW", 87, "S.me.z > 1.5"), tag + "W walks");
        await click("[data-hold=turnRight]", 1200); want(await get("S.me.yaw > .2"), tag + "the turn button turns while it is held");
        const p = await at("#stage"), yaw = await get("S.me.yaw");
        await mouse("mousePressed", p.x, p.y); for (let i = 1; i <= 6; i++) await mouse("mouseMoved", p.x + i * p.w / 40, p.y); await mouse("mouseReleased", p.x + p.w * .15, p.y);
        want(await get("S.me.yaw") < yaw - .1, tag + "dragging turns");
        const mag = await get("S.suit.tools[0].mag"); await click("#stage"); want(await until(`S.suit.tools[0].mag < ${mag}`, 6000), tag + "a tap on the picture fires");
        await click("[data-do=jar]"); want(await get("S.suit.jars === 3"), tag + "the button throws a jar");
        for (let i = 0; i < 3; i++) await click("#deck-field [data-do=hit]");
        want(await get("S.suit.shield === 0 && S.suit.warn") && await run("document.getElementById('vitals').getAttribute('class') === 'warn'"), tag + "three hits empty the shield and the outline warns");
        want(await until("S.suit.shield === 1 && !S.suit.warn", 30000), tag + "it grows back");
        await hold("F2", "F2", 113, 30); want(await until("S.wake.stage === 'look'", 40000), tag + "F2 wakes the suit");
        for (const [k, vk, name] of [["ArrowLeft", 37, 1], ["ArrowRight", 39, 2]]) { await keyEvent("keyDown", k, k, vk); want(await until(`S.wake.look === ${name}`, 4000), `${tag}${k} finds lamp ${name}`); await keyEvent("keyUp", k, k, vk); }
        for (let i = 0; i < 3 && (await get("S.wake.stage")) === "look"; i++) {        /* the other two by tapping the lamp */
          const q = await run(`(() => { const S = SPROUT.S, b = document.getElementById('stage').getBoundingClientRect(), f = .62 * Math.max(b.width, b.height * 1.3), [x, y, z] = SCENE.LAMPS[SUIT.LOOKS[S.wake.look]], r = SUIT.relative(S.me, x, z); return { x: b.x + b.width / 2 + f * r.x / r.z, y: b.y + b.height / 2 - f * Math.tan(Math.atan2(y - 1.65, r.z) - S.me.pitch) }; })()`);
          await mouse("mousePressed", q.x, q.y); await mouse("mouseReleased", q.x, q.y); await until(`S.wake.look > ${i + 2} || S.wake.stage !== "look"`, 4000);
        }
        want(await get("S.wake.stage === 'walk'"), tag + "tapping the lamps ends the look test");
        await run("SPROUT.S.me.yaw = 0"); { const q = await at("#deck-wake [data-hold=ahead]"); await mouse("mousePressed", q.x, q.y); await until("S.wake.stage !== 'walk'", 9000); await mouse("mouseReleased", q.x, q.y); } want(await until("S.wake.stage === 'ready'", 20000), tag + "walking to the ring fills the shield");
        await click("#next"); want(await until("S.wake.struck && S.wake.shield === 0", 3000), tag + "Continue starts the spark test"); want(await until("S.wake.stage === 'done'", 30000), tag + "the shield returns");
        await click("#next"); want(await get("S.view === 'field' && !S.has.tool && !S.has.tracker"), tag + "outside, only shield and health");
        await run("document.activeElement.blur(); scrollTo(0, 0)"); want(await holdUntil("w", "KeyW", 87, "S.has.tool"), tag + "the crate gives the riveter"); want(await until("S.has.tracker", 15000), tag + "the tracker comes last");
        await click("#sound"); want(await get("S.sound"), tag + "sound turns on");
      }
    }
    ws.close();
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  } finally {
    const gone = new Promise((r) => chrome.once("exit", r)); chrome.kill("SIGTERM"); await gone;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); server.close();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
