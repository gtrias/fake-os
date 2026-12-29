"use strict";
/* Captures with headless Chrome. States are set through window.CARAPACE (not part of the display).
   Usage: node half-life-hev/capture.js <out-dir> [state ...]     captures of the stage alone
          node half-life-hev/capture.js --play <out-dir> [1440|360]   real keys and mouse at 1440 px, real touch at 360 px */
const fs = require("node:fs");
const path = require("node:path");

let stop; const stopped = new Promise((_, no) => { stop = no; }); stopped.catch(() => {}); for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => stop(new Error("stopped")));   /* so that Chrome is always closed */
const args = process.argv.slice(2), live = args[0] === "--play"; if (live) args.shift();
const [outDir, ...wanted] = args;
if (!outDir) { console.error("usage: capture.js [--play] <out-dir> [state ...]"); process.exit(2); }

const FULL = "Object.assign(G, { t: 60, phase: 'walk', suit: true, suitAt: 0, cage: 0, said: null }); G.voice.last = Object.fromEntries(Object.keys(R.SAY).map((k) => [k, 1e9])); G.tools = { bar: {}, foam: { clip: 10, spare: 20 }, driver: { clip: 4, spare: 20 }, rods: { spare: 3 } };";
const at = (x, y, z, yaw, pitch = 0) => `Object.assign(G.me, { x: ${x}, y: ${y}, z: ${z}, yaw: ${yaw}, pitch: ${pitch}, ground: true });`;
const ride = (t) => `G.t = ${t}; G.cage = G.me.y = 48 - 46.4 * ${t} / 21.4;`;
/* state: [script, width, height]. At 1920 x 1080 the display keeps its first size, as in the recording. */
const STATES = {
  "display": [FULL + at(24.2, 0, 8.6, 1.62, -.02) + "G.hand = 'driver'; G.tools.driver.spare = 75; G.health = 94; G.energy = 54; G.jets = [3, 0, 0]; G.pain.front = 1; G.healthFade = G.energyFade = 95; G.ammoFade = 190;", 1024, 768],
  "no-tool": [FULL + at(15, 0, 8, 1.7, 0) + "G.hand = 'bar'; G.tools = { bar: {} }; G.health = 88; G.energy = 16; G.torch.on = false;", 1024, 640],
  "lamp-low": [FULL + at(46, -1.2, 7, 1.5, 0) + "G.hand = 'foam'; G.tools.foam = { clip: 41, spare: 176 }; G.health = 78; G.energy = 35; G.torch.charge = 4; G.earth = 5;", 1024, 640],
  "empty": [FULL + at(55, 0, 39.6, 3.1, .1) + "G.hand = 'driver'; G.power = true; G.tools.driver = { clip: 0, spare: 0 }; G.health = 99; G.energy = 15;", 1280, 800],
  "menu": [FULL + at(21, 0, 7.6, -1.5, .02) + "G.planks = 3; G.hand = 'driver'; G.tools.foam = { clip: 10, spare: 12 }; G.health = 100; G.energy = 100; G.menu = { column: 2, id: 'driver' }; G.tools.driver = { clip: 17, spare: 9 };", 1920, 1080],
  "menu-last": [FULL + at(41.7, 0, 8, 1.4, 0) + "G.hand = 'driver'; G.health = 100; G.energy = 100; G.menu = { column: 4, id: 'rods' }; G.tools.rods.spare = 5; delete G.tools.foam;", 1920, 1080],
  "menu-first": [FULL + at(43, 0, 8, 1.9, 0) + "G.hand = 'foam'; G.health = 100; G.energy = 100; G.menu = { column: 0, id: 'bar' };", 1920, 1080],
  "before-suit": [FULL + "G.suit = false; G.tools = {};" + at(10.1, 0, 8.2, 0, -.02), 1920, 1080],
  "suit-on": [FULL + "G.tools = {};" + at(10.1, .28, 6, .5, 0) + "G.health = 100; G.energy = 0;", 1920, 1080],
  "lamp-on": [FULL + "G.tools = {};" + at(8, 0, 6, 2.2, -.2) + "G.health = 100; G.energy = 0; G.torch.on = true;", 1920, 1080],
  "pickup": [FULL + "G.tools = {};" + at(7.4, 0, 8.6, 1.3, 0) + "G.health = 100; G.energy = 15; G.energyFade = 90; R.note('cell'); G.taken.cell1 = 1;", 1920, 1080],
  "title": [ride(3), 1920, 1080], "place-typing": [ride(6), 1920, 1080], "place": [ride(6.9), 1920, 1080], "name": [ride(17.7), 1920, 1080],
  "voice": [FULL + "G.tools = {};" + at(10.1, 0, 7.4, 2.6, 0) + "G.health = 100; G.energy = 0; G.said = { text: R.SAY.hello[0], t: G.t - 1.05 };", 1280, 800],
  "low-health": [FULL + at(27, 0, 8.4, 1.5, 0) + "G.hand = 'foam'; G.health = 22; G.energy = 0; G.tiles = [{ kind: 'heat', until: 1e9 }, { kind: 'shock', until: 1e9 }, { kind: 'gas', until: 1e9 }]; G.pain.right = .9; G.pain.left = .6; G.pain.rear = .8; G.t = 60.6;", 1280, 800],
  "vault": [FULL + at(43, 0, 9.4, 1.75, -.12) + "G.hand = 'rods';", 1280, 800], "gas": [FULL + at(55, 0, 15.4, 3.14, -.2) + "G.hand = 'driver'; G.power = true;", 1280, 800], "bridge": [FULL + at(55, 0, 39.4, 3.2, .06) + "G.hand = 'driver'; G.power = true;", 1280, 800],
  "bridge-down": [FULL + at(57.6, 0, 39.4, 3.4, -.1) + "G.hand = 'driver'; G.power = true; G.latches = [true, true]; G.bridge = 1;", 1280, 800], "stair": [FULL + at(55, 0, 57.2, 3.14, -.6) + "G.hand = 'driver'; G.power = true;", 1280, 800], "exit": [FULL + at(55, -8, 66.2, 3.14, 0) + "G.hand = 'driver'; G.power = true;", 1280, 800],
  "hall": [FULL + "G.suit = false; G.tools = {};" + at(-1, 0, 3, 2.7, 0), 1280, 800], "suit-room": [FULL + "G.suit = false; G.tools = {};" + at(6.6, 0, 8.6, 1, -.04), 1280, 800],
  "report": [FULL + at(55, 24, 73, 3.14, 0) + "G.phase = 'done'; G.ended = 45; G.tally = { hurt: 34, falls: 1, tries: 0, time: 251 }; G.health = 66; G.energy = 30;", 1280, 800],
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"); fs.mkdirSync(outDir, { recursive: true });
  await withChrome((tools) => Promise.race([stopped, work(tools)]));
  async function work({ send, run, open, problems }) {
    const page = async (width, height, reduce = false) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 640 }); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await open("/half-life-hev/"); for (let i = 0; i < 200 && !(await run("CARAPACE.ready")); i++) await sleep(50);
    };
    const save = async (name, clip) => { const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); fs.writeFileSync(path.join(outDir, name + ".png"), Buffer.from(shot.data, "base64")); };
    if (!live) {
      const list = wanted.length ? wanted : Object.keys(STATES); let lost = 0; await page(1920, 1400);
      while (list.length) { const name = list.shift();
        const [script, w, h] = STATES[name];
        await run(`(async () => { const s = document.getElementById("stage"); s.style.cssText = "flex:none;width:${w}px;height:${h}px"; document.getElementById("next").style.display = "none"; CARAPACE.freeze(); CARAPACE.calm(false); window.fit ||= HUD.scale; HUD.scale = ${w} === 1920 ? () => 1 : window.fit; SCENE.scale = 1; const R = RULES; R.reset(); document.querySelector("[data-do=restart]").click(); const G = CARAPACE.G; ${script} SCENE.clear(); CARAPACE.size(); SCENE.settle(40); CARAPACE.show(0); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); CARAPACE.show(0); })()`);
        if (await run("SCENE.lost()")) { if (++lost > 4) throw new Error("WebGL is lost again and again"); await sleep(3000); await page(1920, 1400); list.unshift(name); continue; }
        const b = await run("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()"); await save(name, b); console.log(name, `${b.width}x${b.height}`);
      }
    } else await play({ send, run, page, save, problems });
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests"); if (problems.length) process.exitCode = 1;
  }
})().catch((e) => { console.error(e); process.exit(1); });

async function play({ send, run, page, save, problems }) {
  const want = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) { problems.push(what); run("JSON.stringify([CARAPACE.G.phase, CARAPACE.G.me, CARAPACE.G.health])").then((s) => console.log("     " + s)); } };
  const CODES = { w: 87, x: 88, e: 69, f: 70, r: 82, 1: 49, 3: 51, 5: 53, Enter: 13, Escape: 27, " ": 32, ArrowLeft: 37, ArrowRight: 39 };
  const key = (type, k) => send("Input.dispatchKeyEvent", { type, key: k, windowsVirtualKeyCode: CODES[k], ...(type === "keyDown" && k.length === 1 ? { text: k } : {}) });
  const hit = async (k, ms = 40) => { await key("keyDown", k); await sleep(ms); await key("keyUp", k); await sleep(40); };
  const get = (e) => run(`(() => { const G = CARAPACE.G; return ${e}; })()`);
  const until = async (e, ms = 20000) => { for (let t = 0; t < ms; t += 40) { if (await get(e)) return true; await sleep(40); } return false; };
  for (const [width, height, reduce] of [[1440, 900, false], [360, 740, true]].filter(([w]) => !wanted.length || wanted.includes(String(w)))) {
    const tag = `${width} px${reduce ? ", reduced motion" : ""}: `, narrow = width < 640; await page(width, height, reduce);
    await run("(() => { const draw = SCENE.render; let n = 0, last; SCENE.render = (...a) => (n++ % 8 ? last : (last = draw(...a))); })()");   /* one picture in eight, for a machine without a graphics card */
    want(await run("document.documentElement.scrollWidth <= innerWidth"), tag + "no sideways scroll");
    const middle = (sel) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; })()`);
    const down = (x, y) => (narrow ? send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }) : send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }));
    const move = (x, y) => (narrow ? send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] }) : send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 }));
    const up = (x, y) => (narrow ? send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }) : send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }));
    const press = async (sel, ms = 40) => { const p = await middle(sel); await down(p.x, p.y); await sleep(ms); await up(p.x, p.y); await sleep(60); };
    if (narrow) await send("Emulation.setTouchEmulationEnabled", { enabled: true });
    /* turn towards a place with a drag, then walk with the key or the button until it is near */
    const face = async (x, z) => { for (let i = 0; i < 6; i++) { const d = await get(`(() => { const d = Math.atan2(${x} - G.me.x, -(${z} - G.me.z)) - G.me.yaw; return Math.atan2(Math.sin(d), Math.cos(d)); })()`); if (Math.abs(d) < .03) return; const p = await middle("#hud"), px = Math.max(-p.w * .4, Math.min(p.w * .4, -d * Math.max(300, p.h) / 2.2)); await down(p.x - px / 2, p.y); for (const f of [.02, .25, .5, .75, 1]) await move(p.x - px / 2 + px * f, p.y); await up(p.x + px / 2, p.y); await sleep(120); } };
    const go = async (x, z, near = .5, jump = false) => {
      for (let i = 0; i < 14; i++) {
        await face(x, z); const left = await get(`Math.hypot(${x} - G.me.x, ${z} - G.me.z)`); if (left < near) return true; const a = narrow ? await middle("[data-hold=ahead]") : null, j = narrow && jump && i === 0 ? await middle("[data-hold=jump]") : null;
        if (j) await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a.x, y: a.y, id: 1 }, { x: j.x, y: j.y, id: 2 }] }); else if (narrow) await down(a.x, a.y); else await key("keyDown", "w"); if (jump && i === 0 && !narrow) await key("keyDown", " ");
        const now = await get("G.t"); await until(`Math.hypot(${x} - G.me.x, ${z} - G.me.z) < ${near * .8} || G.phase !== 'walk' || G.t > ${now + .1 + left / 4.4}`, 15000); if (narrow) await up(a.x, a.y); else await key("keyUp", "w"); if (jump && i === 0 && !narrow) await key("keyUp", " "); await sleep(60);
      }
      return false;
    };
    await sleep(400); await save(`play_${width}_start`); if (narrow) await press("#next"); else await hit("Enter"); want(await until("G.phase === 'walk'", 5000), tag + "the ride can be skipped"); await sleep(900);
    await save(`play_${width}_hall`); await go(0, 8); await go(5.2, 8); await go(8.6, 8.4); want(!(await get("G.suit")) && await go(10.1, 6.2, .5) && await until("G.suit", 3000), tag + "walking to the stand puts the suit on"); await save(`play_${width}_suit`);
    want(await until("G.voice.last.hello > 0 && /^Suit: /.test(document.getElementById('live').textContent)", 6000), tag + "the suit speaks, and the page says it too");
    await go(10.1, 8); await go(7.4, 9.2, .7); want(await until("G.energy === 15", 3000), tag + "a cell gives 15 of energy"); if (narrow) await press("[data-do=torch]"); else await hit("f"); want(await until("G.torch.on", 2000), tag + "the lamp lights"); if (narrow) await press("[data-do=torch]"); else await hit("f");
    await go(11, 8); await go(15.6, 8, .4); want(await until("G.hand === 'bar'", 2000), tag + "the pry bar is taken"); await go(18.3, 8, .35); await face(20, 8);
    for (let i = 0; i < 8 && await get("G.planks < 3"); i++) { await until("!G.wait", 2000); await press("#hud"); } want(await get("G.planks === 3"), tag + "a tap on the picture breaks the planks"); await save(`play_${width}_planks`);
    await go(22.4, 8); await go(24.6, 10.9, .5); await go(25.6, 8, .4); want(await get("G.hand === 'foam'"), tag + "the foam gun is taken");
    if (narrow) await press("#col1"); else await hit("1"); want(await get("G.menu && G.menu.id === 'bar'"), tag + "1 opens the first column"); if (narrow) await press("#col3"); else await hit("3"); want(await get("G.menu.id === 'foam'"), tag + "3 opens the third"); await save(`play_${width}_menu`); await press("#hud"); want(await get("G.hand === 'foam' && !G.menu"), tag + "a tap takes the tool");
    await face(29, 6.1); for (let i = 0; i < 6 && await get("G.jets[0] < 3"); i++) { await until("!G.wait && !G.reload", 4000); if (narrow) await press("[data-hold=fire]"); else await hit("x"); } want(await get("G.jets[0] >= 3"), tag + "foam plugs the first leak");
    const before = await get("G.health + G.energy"); await go(31.6, 8, .3); await go(32.6, 8, .3); want(await until(`G.health + G.energy < ${before}`, 4000) && await until("G.tiles.length > 0", 500), tag + "standing in the next one hurts"); await save(`play_${width}_hurt`);
    await run("(() => { const G = CARAPACE.G; G.power = true; G.health = 100; G.phase = 'walk'; G.jets = [3, 3, 3]; Object.assign(G.me, { x: 55, y: 0, z: 14.4, yaw: Math.PI }); })()"); await sleep(300); want(await go(54.8, 19.1, .45), tag + "on the first duct"); want(await go(55.6, 22.8, .6, true) && await get("G.me.y > -.3"), tag + "Space jumps to the next");
    await run("(() => { const G = CARAPACE.G; G.health = 100; G.phase = 'walk'; Object.assign(G.me, { x: 55, y: -8, z: 72.4, yaw: Math.PI, pitch: 0 }); })()"); await go(56, 73.7, .35); await face(56.5, 74.6); if (narrow) await press("[data-hold=use]", 200); else await hit("e", 200); want(await until("G.phase === 'leave'", 2000), tag + "the lever starts the hoist"); want(await until("G.phase === 'done'", 20000), tag + "and the walk ends"); await sleep(2500); await save(`play_${width}_end`);
    if (narrow) await press("#next"); else await hit("Enter"); want(await until("G.phase === 'ride'", 1000), tag + "Enter starts again"); await press("#sound"); want(await run("document.getElementById('sound').getAttribute('aria-pressed') === 'true'"), tag + "sound turns on"); await press("#sound");
    if (narrow) await send("Emulation.setTouchEmulationEnabled", { enabled: false });
  }
}
