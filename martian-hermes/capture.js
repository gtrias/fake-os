"use strict";
/* Captures of each screen and real runs by keyboard and by pointer, in one headless Chrome.
   node martian-hermes/capture.js <out-dir> [state ... | --run] */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ... | --run]"); process.exit(2); }

const steer = "const G = R.game.S; Object.assign(G, { phase: 'clamps', range: 0, x: 0, y: 0, toX: 0, toY: 0, clamps: { L: true, R: false } });";
const STATES = {   /* [width of the picture, script] */
  scheme: [1200, `${steer} R.open('scheme');`], approach: [1440, `${steer} R.open('approach');`], flight: [1200, "R.S.course = 134.5; R.open('flight');"],
  receiver: [1440, "R.open('receiver');"], photos: [1280, "R.game.S.photos.splice(0, 13, ...[3, 9, 6.5, 11, 14.5].map((place, i) => ({ place, lines: 100, board: null, n: i + 1 }))); R.act('photos'); R.open('receiver');"],
  bunks: [1280, "R.open('diary');"], garden: [1280, "R.act('cam:1'); R.open('diary');"], dashcam: [1280, "R.act('cam:2'); R.open('diary');"],
  weather: [1200, "R.open('habitat');"], soil: [1200, "R.open('habitat'); R.act('page:soil');"], rover: [1200, "R.S.rover.air = .4; R.S.rover.pump = true; R.open('rover');"], wall: [1200, "R.open('base');"],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    let failed = 0; const ok = (good, what) => { console.log((good ? "ok   " : "FAIL ") + what); if (!good) failed++; };
    const page = async (width, height, reduce = false) => { await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 }); await open("/martian-hermes/"); await run("document.fonts.ready.then(() => 1)"); await sleep(250); };
    const save = async (name, clip) => { const s = await send("Page.captureScreenshot", { format: "png", ...(clip && { captureBeyondViewport: true, clip: { ...clip, scale: 1 } }) }); fs.writeFileSync(path.join(out, `cap_${name}.png`), Buffer.from(s.data, "base64")); };
    const full = async (name) => save(name, { x: 0, y: 0, width: await run("innerWidth"), height: await run("document.documentElement.scrollHeight") });
    const list = wanted.filter((w) => w !== "--run"), real = !wanted.length || wanted.includes("--run");
    for (const name of list.length ? list : wanted.length ? [] : Object.keys(STATES)) {
      const [width, script] = STATES[name]; await page(1700, 1300);
      await run(`{ const R = ROVELL; R.hold(); ${script} document.head.insertAdjacentHTML('beforeend', '<style>#stage > * > svg, #photo.photo { width: ${width}px !important; min-width: 0 !important; max-width: none !important } main { display: flex !important }</style>'); document.querySelector('#photo').className = 'photo'; dispatchEvent(new Event('resize')); }`); await sleep(400);
      const box = await run("(() => { const e = document.querySelector('#photo:not([hidden])') || document.querySelector('#svg svg'), r = e.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; })()"); await save(name, box); console.log(name, Math.round(box.width), Math.round(box.height));
    }
    if (real) {
      const CODES = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Enter: 13, Escape: 27 };
      const key = async (k) => { const p = { key: k, code: k.length === 1 ? (/\d/.test(k) ? "Digit" + k : "Key" + k.toUpperCase()) : k, windowsVirtualKeyCode: CODES[k] ?? k.toUpperCase().charCodeAt(0), ...(k.length === 1 || k === "Enter" ? { text: k === "Enter" ? "\r" : k } : {}) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
      const press = async (s, touch) => { const p = await run(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(s)})].find((x) => x.getClientRects().length); if (!e) return null; let r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); } const x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); return { x, y, w: r.width, h: r.height, free: !!top && (e.contains(top) || top.contains(e)) }; })()`); if (!p?.free) { ok(false, `reachable: ${s} ${JSON.stringify(p)}`); return p; } if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const t of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: t, x: p.x, y: p.y, button: "left", clickCount: 1 }); await sleep(60); return p; };
      const until = async (e, ms = 40000) => { for (let t = 0; t < ms; t += 100) { if (await run(e)) return true; await sleep(100); } return false; };
      const phase = (p) => `ROVELL.game.S.phase === '${p}'`, wide = async (tag) => ok(await run("document.documentElement.scrollWidth <= innerWidth"), `${tag}: no sideways scroll`);
      const steerWith = async (go) => { for (let i = 0; i < 60; i++) { const [x, y] = await run("[ROVELL.game.S.toX, ROVELL.game.S.toY]"); if (Math.abs(x) < .06 && Math.abs(y) < .06) return; await go(Math.abs(x) >= .06 ? (x > 0 ? "Right" : "Left") : y > 0 ? "Down" : "Up"); } };
      /* by keyboard: signs by hand, then the ship */
      await page(1440, 900); await key("2"); ok(await run("ROVELL.view === 'receiver'"), "keyboard: 2 opens the receiver"); await wide("receiver 1440");
      for (const [i, sign] of [4, 7, 4, 15].entries()) { const d = await run(`(() => { let d = (${sign} - Math.round(ROVELL.game.S.goal)) % 17; if (d > 8) d -= 17; if (d < -8) d += 17; return d; })()`); for (let k = 0; k < Math.abs(d); k++) await key(d < 0 ? "ArrowLeft" : "ArrowRight"); await until(`ROVELL.game.S.at === ${sign}`); await key("Enter"); await until("ROVELL.game.S.shot && ROVELL.game.S.shot.lines > 40"); if (i === 2) await save("run_lines"); await until("!ROVELL.game.S.shot"); }
      ok(await until(`${phase("climb")} || ${phase("steer")}`), "keyboard: four signs by hand spell GO and she answers"); await until(phase("steer")); await save("run_answer");
      await press("#next"); ok(await run("ROVELL.view === 'approach'"), "the button goes to the ship"); await key("l"); await key("r"); await steerWith((d) => key("Arrow" + d)); await sleep(700); await save("run_approach");
      for (let i = 0; i < 300 && !(await run(phase("clamps"))); i++) { await steerWith((d) => key("Arrow" + d)); await sleep(100); } ok(await run(phase("clamps")), "keyboard: the pod comes into the ring"); await key("l"); await key("r"); ok(await until(phase("home")), "keyboard: both clamps catch it"); await sleep(400); await save("run_home");
      for (const k of "13456") { await key(k); await wide(`screen ${k}, 1440`); await save("page_" + k); }
      await press('#svg [data-do="zoom:7"]'); await save("run_zoom"); ok(await run("!document.querySelector('#unzoom').hidden"), "base: a panel opens large"); await key("Escape"); ok(await run("document.querySelector('#unzoom').hidden"), "base: Esc goes back");
      await key("4"); await key("ArrowRight"); ok(await run("ROVELL.S.hour === 2"), "habitat: an arrow moves the hours"); await press('#svg [data-do="probe"]'); ok(await run("Math.abs(ROVELL.S.probe[0] - 640) < 5"), "habitat: a press reads the wind there");
      await key("5"); await key("c"); await sleep(900); ok(await run("ROVELL.S.rover.x !== 330 && ROVELL.S.rover.speed > 3"), "rover: C drives"); await press('#svg [data-do="eye:C7"]'); ok(await run("ROVELL.S.eye === 'C7'"), "rover: a camera button works");
      await key("3"); await press("#say"); await send("Input.insertText", { text: "Beans, sol 212." }); await save("run_entry"); await key("Enter"); ok(await run("ROVELL.S.entries.length === 1 && document.querySelector('#entries').textContent.includes('Beans')"), "diary: an entry is kept");
      await key("Tab"); await run("document.activeElement.blur()"); await key("1"); await press('.deck [data-do="screen:flight"]'); await key("ArrowRight"); ok(await run("ROVELL.S.course === 130"), "flight: an arrow turns the course"); await press('#svg [data-do="lever:1"]'); ok(await run("/1 warning/.test(document.querySelector('#flight-note').textContent)"), "flight: a lever lights a warning");
      await press("#sound"); ok(await run("document.querySelector('#sound').ariaPressed === 'true'"), "sound turns on");
      /* by touch, 360 px, reduced motion */
      await page(360, 740, true); await wide("ship 360"); await full("phone_ship"); await press("#next", true); await wide("receiver 360"); await full("phone_receiver"); await press("#word", true); await send("Input.insertText", { text: "go" }); await press("#spell button", true);
      ok(await until(phase("steer")), "touch: the word GO typed, she answers"); await press("#next", true); await press('.deck [data-do="clamp:L"]', true); await press('.deck [data-do="clamp:R"]', true); await steerWith((d) => press(`.deck [data-do="burn:${d.toLowerCase()}"]`, true)); await run("scrollTo(0, 0)"); await save("phone_steer"); for (let i = 0; i < 300 && !(await run(phase("clamps"))); i++) { await steerWith((d) => press(`.deck [data-do="burn:${d.toLowerCase()}"]`, true)); await sleep(100); } ok(await run(phase("clamps")), "touch: the pod comes in"); await press('.deck [data-do="clamp:L"]', true); await press('.deck [data-do="clamp:R"]', true); ok(await until(phase("home")), "touch: caught");
      for (const t of ["diary", "habitat", "rover", "base"]) { await press("#tab-" + t, true); await wide(t + " 360"); await full("phone_" + t); }
      await press("#again", true); ok(await run(phase("spell")), "start over");
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); if (problems.length || failed) process.exitCode = 1;
  });
})();
