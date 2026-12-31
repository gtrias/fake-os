"use strict";
/* Captures in headless Chrome, and whole visits by keyboard, by finger and with reduced motion.
   States are set through window.EBBTIDE, which is not part of the machine.
   Usage: node stories-untold/capture.js <out-dir> [state ... | story | phone | calm | flash | flat] */
const fs = require("node:fs"), path = require("node:path");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: node stories-untold/capture.js <out-dir> [state ... | story | phone | calm | flash | flat]"); process.exit(2); }

const play = (...lines) => lines.map((l) => `E.enter(${JSON.stringify(l)});`).join(" ") + " E.settle(); E.begin();";
const DARK = play("go in", "search coat", "light lamp", "look") + " G.mix = 0;";
/* A state is a picture of 1920 x 816, as the frames are without their black bands. */
const STATES = {
  s1_wait: `${DARK} E.enter("wait"); E.enter("answer phone"); E.settle(); E.run(12); E.enter("look at the lamp"); G.say.n = 0;`,
  s1_typing: `E.begin(); E.run(9); document.getElementById("line").value = "read notice";`,
  s1_reply: `E.begin(); E.run(9); E.enter("read notice"); E.run(3.2);`,
  s1_office: `${DARK} for (const l of ["wait", "wait", "answer phone", "open clock", "take key", "go east", "go east"]) E.enter(l); E.settle(); G.say.place = 1e9; E.enter("look at the person"); E.run(9);`,
  s2_red: `E.boot(); E.run(.5); G.flash = 0;`, s2_wide: `E.boot(); E.run(1.2);`, s2_lines: `E.boot(); E.run(2.6);`, s2_brick: `E.boot(); E.run(4.1);`, s2_fill: `E.boot(); E.run(4.9);`, s2_title: `E.boot(); E.run(8);`,
  s2_white: `${DARK} E.EVENTS.tvoff(); E.run(3.05);`, s2_plain: `${DARK} E.boot(true); E.run(.2); G.flash = 0;`, s2_broken: `${DARK} E.boot(true); E.run(1.75);`, s2_scrawl: `${DARK} E.boot(true); E.run(3.3);`,
  s3_half: `E.go("manual"); E.run(2.1);`, s3_seal: `E.go("manual"); E.run(5);`, s3_page: `E.go("manual"); E.open(1); E.run(9);`,
  s4_bench: `E.go("bench"); E.use("camera"); E.use("charge"); E.run(1);`, s4_look: `E.go("bench"); Object.assign(G.bench, { camera: true, view: 1, charge: 1, stage: 1, gen: true, freq: 47, wave: 1 }); E.run(.2);`,
  s4_red: `E.go("bench"); Object.assign(G.bench, { camera: true, view: 2, stage: 2, gen: true, freq: 47, wave: 2, amp: true, level: 7, laser: true, nm: "589" }); E.use("run"); E.run(2.4);`,
  s5_code: `E.go("radio"); document.getElementById("word").value = "2340"; E.run(.1);`, s5_dark: `E.go("radio"); E.run(.1);`,
  s5_send: `E.go("radio"); Object.assign(G.radio, { open: true, mode: "AM", khz: 1640, sent: "KEEP TO THE LEFT OF THE LIGHT" }); E.send(); E.run(1.2);`,
  s5_voice: `E.go("radio"); Object.assign(G.radio, { open: true, mode: "AM", khz: 1640 }); E.run(9);`,
};
/* s5_send against the still of Steam, taken from a little farther to the left */
const CAMS = { s5_send: [-148, -156, 2010, 854] };

async function main() {
  const { sleep, withChrome } = await import("../tools/chrome.mjs");
  fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (w, h, { calm = false, clear = true } = {}) => {
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 }); await send("Emulation.setTouchEmulationEnabled", { enabled: w < 500 });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
      await open("/stories-untold/"); if (clear) { await run("localStorage.clear()"); await open("/stories-untold/"); } await sleep(300);
    };
    const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(r.data, "base64")); console.log(`cap_${name}.png`); };
    const ok = (v, what) => { console.log(`${v ? "ok  " : "FAIL"} ${what}`); if (!v) process.exitCode = 1; };
    const until = async (cond, ms = 30000) => { for (let t = 0; t < ms; t += 50) { if (await run(`(() => { const E = EBBTIDE, G = E.G, S = G.game.s; return !!(${cond}); })()`)) return true; await sleep(50); } return false; };
    const CODES = { Enter: 13, Escape: 27, Tab: 9, " ": 32, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, F1: 112, F2: 113, F3: 114, F4: 115 };
    const key = async (k, modifiers = 0) => { const text = k === "Enter" ? "\r" : k.length === 1 ? k : undefined, base = { key: k, code: k, windowsVirtualKeyCode: CODES[k] ?? k.toUpperCase().charCodeAt(0), modifiers }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...base, text }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...base }); };
    const type = async (text) => { for (const c of text) await key(c); await key("Enter"); };
    const press = async (x, y, touch) => { if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const kind of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: kind, button: "left", clickCount: 1, x, y }); await sleep(60); };
    const on = async (selector, touch) => { await run(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: "nearest" })`); await press(...await run(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`), touch); };
    const at = async (x, y, touch) => press(...await run(`(scrollTo(0, 0), EBBTIDE.point(${x}, ${y}))`), touch), focus = () => run("document.activeElement.id || document.activeElement.tagName");
    const all = !wanted.length, rest = wanted.filter((w) => !STATES[w]);

    for (const name of all ? Object.keys(STATES) : wanted.filter((w) => STATES[w])) {
      await page(1920, 816); await run(`(() => { const E = EBBTIDE, G = E.G, s = document.createElement("style"); s.textContent = ".site-bar, .deck, details { display: none !important } body .stage.stage { flex: none; height: 816px !important; max-height: none }"; document.head.append(s); E.hold(); G.lean = false; G.t = 1; ${STATES[name]} })()`); await sleep(150);
      await run(`(() => { const G = EBBTIDE.G; G.jolt = 0; G.cam = G.camTo = ${JSON.stringify(CAMS[name] ?? [0, 0, 1920, 816])}; EBBTIDE.paint(); })()`); await sleep(120); await shot(name);
    }

    if (all || rest.includes("story")) { // from a fresh visit to the end, with nothing but keys
      await page(1366, 768); ok(await focus() === "line", "story: the keyboard is on the line from the start");
      await key("Tab"); ok(await run("!document.activeElement.closest('.site-bar') && !!document.activeElement.closest('main')"), "story: the first Tab stays inside the tribute"); await key("Enter"); ok(await run("location.pathname === '/stories-untold/' && EBBTIDE.G.scene === 'tv'"), "story: and Enter does not leave the page"); await run("document.getElementById('line').focus()");
      await run("EBBTIDE.boot()"); await key("x"); ok(await until("G.tv.mode === 'story'", 3000), "story: any key ends the tape"); await sleep(300); await run("EBBTIDE.rush(3)");
      const go = async (text, check, what) => { await type(text); ok(await until(check, 15000), `story: ${what ?? text}`); };
      await go("read the notice", "G.say.pages[0].includes('23:40')"); await sleep(1500); await shot("story_reply"); await go("go in", "S.room === 'waiting'"); await go("search the coat", "S.matches === 3"); await go("light the lamp", "S.lit"); ok(await until("G.mix === 0 && G.clock === '00:00'", 20000), "story: the lamp of the room goes out too"); await shot("story_dark");
      await go("z", "S.turns >= 5"); await go("z", "S.phone === 'ringing'", "the telephone rings"); await go("answer it", "G.say.pages.length", "IT is not the telephone yet"); await go("answer the phone", "S.phone === 'answered'"); await go("open clock then take key", "S.key", "two commands in one line"); ok(await until("G.clock === '23:40'", 15000), "story: the clock of the room runs to the hour");
      await go("unlock the door", "S.door === 'open'"); await go("e", "S.room === 'office'"); await go("x person", "G.say.figure > .9", "somebody stands in the glass"); await shot("story_figure"); await go("turn the television off", "S.off"); ok(await until("G.tv.mode === 'closing' || G.tv.mode === 'dead'", 15000), "story: the picture closes"); ok(await until("G.tv.mode === 'story'", 20000), "story: and it starts again");
      await go("undo", "!S.off", "undo takes even that back"); await go("turn off tv", "S.off"); await until("G.tv.mode === 'dead'", 15000); await key("x"); await until("G.tv.mode === 'story'", 20000);
      await go("ring the bell three times", "S.box === 'steps'"); await go("take the box", "S.box === 'carried'"); ok(await until("!document.getElementById('phone').hidden", 15000), "story: the telephone of the room is for the visitor"); await sleep(1500); await shot("story_phone"); await go("answer the telephone", "G.scene === 'manual'", "to the manual");
      ok(await until("G.book.page === 0", 9000), "story: the seal, then the list"); await key("Enter"); ok(await until("G.book.page === 1", 2000), "story: Enter opens the first test"); await key("Enter"); ok(await until("G.scene === 'bench'", 2000), "story: Enter turns to the bench"); ok(await focus() === "camera", "story: the keyboard is on the bench");
      const to = async (id) => { for (let i = 0; i < 40 && await focus() !== id; i++) await key("Tab"); return await focus() === id; }, slide = async (id, n) => { ok(await to(id), `story: Tab reaches ${id}`); for (let i = 0; i < 60; i++) { const v = await run(`+document.getElementById("${id}").value`); if (v === n) break; await key(v < n ? "ArrowRight" : "ArrowLeft"); } };
      const tab = async (selector, k = " ") => { for (let i = 0; i < 40; i++) { if (await run(`document.activeElement.matches(${JSON.stringify(selector)})`)) { await key(k); return; } await key("Tab"); } ok(false, `story: Tab reaches ${selector}`); }, home = () => run("document.getElementById('camera').focus()");
      await tab("#camera"); await tab("#run"); ok(await run("document.getElementById('bench-say').textContent.startsWith('Nothing: the signal generator is off')"), "story: a wrong bench says what is missing"); await home(); await tab("#gen"); await tab("[data-wave='1']"); await slide("freq", 47); await tab("#amp"); await slide("level", 3); await shot("story_bench"); await tab("#run"); ok(await until("G.bench.stage === 1", 2000), "story: test 1");
      await sleep(3000); await home(); await tab("[data-view='1']"); await tab("#amp"); await tab("#charge"); ok(await until("G.bench.charge === 1", 9000), "story: the lamp unit is ready"); await tab("#run"); ok(await until("G.bench.stage === 2", 2000), "story: test 2"); await sleep(900); await shot("story_look");
      await home(); await tab("[data-view='2']"); await tab("[data-wave='2']"); await tab("#amp"); await slide("level", 7); await tab("#laser"); await key("Tab"); for (const c of "589") await key(c); await tab("#run"); ok(await until("G.bench.stage === 3", 2000), "story: test 3"); await sleep(2500); await shot("story_light");
      await tab("#to-radio", "Enter"); ok(await until("G.scene === 'radio'", 2000) && await focus() === "word", "story: to the radio"); await type("1234"); ok(await run("!EBBTIDE.G.radio.open"), "story: a wrong code"); await sleep(300); await shot("story_code"); await type("2340"); ok(await run("EBBTIDE.G.radio.open"), "story: the hour of the last boat is the code");
      ok(await run("document.activeElement.dataset.mode === 'AM'"), "story: the keyboard is on the modes"); await key("Enter"); await slide("khz", 1640); ok(await run("EBBTIDE.G.radio.found"), "story: the boat is found"); await sleep(4500); await shot("story_boat"); await run("document.getElementById('word').focus()"); await type("keep to the left of the light"); await sleep(3500); await shot("story_send");
      ok(await until("G.scene === 'tv' && S.end", 20000), "story: back to the television"); ok(await until("G.mix === 1 && E.ready()", 30000), "story: the lamp comes on again"); await sleep(6000); await shot("story_end"); ok(await run("EBBTIDE.G.game.text.includes('KEEP TO THE LEFT OF THE LIGHT')"), "story: the last words are the visitor's");
      await run("EBBTIDE.rush(1)"); await page(1366, 768, { clear: false }); ok(await run("!!EBBTIDE.G.game.s.end"), "story: the place is still there after a reload"); await key("x"); await sleep(200); await type("restart"); await sleep(300); ok(await run("!EBBTIDE.G.game.s.end && EBBTIDE.G.bench.stage === 0 && !EBBTIDE.G.radio.open"), "story: RESTART forgets everything");
    }
    for (const [w, h] of all || rest.includes("phone") ? [[360, 740], [1440, 900]] : []) {
      const touch = w < 500, tag = touch ? "finger" : "mouse", wide = async (what) => ok(await run("document.documentElement.scrollWidth <= innerWidth"), `${tag}: no sideways scroll, ${what}`), snap = async (n) => { if (touch) { await run("scrollTo(0, 0)"); await sleep(1300); await shot(`phone_${n}`); } };
      await page(w, h); await run("EBBTIDE.rush(2)"); await wide("television"); await sleep(2500); await snap("tape"); await at(400, 430, touch); ok(await until("G.tv.mode === 'story'", 2000), `${tag}: a press ends the tape`); await on("[data-line='hint']", touch); ok(await until("G.say.pages[0]?.includes('NOTICE')", 2000), `${tag}: the button of words`); await sleep(3000); await snap("story");
      await run("for (const l of ['go in', 'search coat', 'light lamp', 'wait', 'wait', 'answer phone', 'open clock', 'take key', 'go east', 'go east']) EBBTIDE.enter(l); EBBTIDE.settle()"); await sleep(400); await run("EBBTIDE.G.lean = false; EBBTIDE.G.back = 0; EBBTIDE.aim()"); await sleep(1500); await snap("room"); await at(755, 257, touch); ok(await run("EBBTIDE.G.game.s.off"), `${tag}: the switch of the television itself turns it off`);
      await run("EBBTIDE.enter('look'); EBBTIDE.settle(); EBBTIDE.begin(); for (const l of ['ring bell three times', 'take box']) EBBTIDE.enter(l); EBBTIDE.settle()"); await sleep(1800); await at(1625, 160, touch); ok(await until("G.scene === 'manual'", 15000), `${tag}: a press on the telephone picks it up`); await wide("manual"); await on("[data-page='1']", touch); await sleep(3200); await snap("manual");
      await on("#to-bench", touch); await wide("bench"); const show = async (part) => { if (touch) { await run(`EBBTIDE.aim("${part}")`); await sleep(1500); } };
      await run("EBBTIDE.use('camera')"); await show("generator"); await at(1382, 552, touch); await at(1535, 507, touch); await snap("generator"); for (let i = 0; i < 16; i++) await at(1670, 495, touch); ok(await run("EBBTIDE.G.bench.gen && EBBTIDE.G.bench.wave === 1 && EBBTIDE.G.bench.freq === 47"), `${tag}: the generator works in the picture`);
      await show("amplifier"); await at(1860, 580, touch); for (let i = 0; i < 3; i++) await at(1874, 480, touch); ok(await run("EBBTIDE.G.bench.amp && EBBTIDE.G.bench.level === 3"), `${tag}: and the amplifier`); await show("charger"); await at(505, 760, touch); ok(await run("EBBTIDE.G.bench.stage === 1"), `${tag}: and the green button`); await show("monitor"); await snap("bench");
      await run("Object.assign(EBBTIDE.G.bench, { stage: 2, laser: false, nm: '' })"); await show("laser"); await at(1369, 665, touch); for (const [x, y] of [[1605, 702], [1605, 734], [1638, 734]]) await at(x, y, touch); ok(await run("EBBTIDE.G.bench.nm === '589'"), `${tag}: and the keys of the laser`); await snap("laser");
      await run("EBBTIDE.go('radio')"); await wide("radio"); await snap("code"); await run("EBBTIDE.G.radio.open = true"); await show("receiver"); await at(1492, 418, touch); await at(1806, 394, touch); await at(1806, 394, touch); await at(1806, 394, touch); await at(1745, 390, touch); await at(1694, 387, touch); ok(await run("EBBTIDE.G.radio.mode === 'AM' && EBBTIDE.G.radio.khz === 1640"), `${tag}: the keys of the receiver`); await show("receiver"); await snap("radio");
      await on("#sound", touch); ok(await run("document.getElementById('sound').getAttribute('aria-pressed') === 'true'"), `${tag}: sound turns on`); await sleep(300);
    }
    if (all || rest.includes("calm")) {
      await page(1366, 768, { calm: true }); ok(await run("EBBTIDE.G.flash === 0 && EBBTIDE.tape(0, false).colour > 900"), "calm: the title is whole at once, without a flash"); const look = "(EBBTIDE.paint(), document.getElementById('glass').toDataURL())", a = await run(look); await sleep(700); ok(a === await run(look), "calm: and it stands still");
      await key("x"); await sleep(100); await type("go in"); await type("search coat"); await type("light lamp"); await sleep(400); await key("x"); await key("x"); ok(await until("G.mix === 0", 4000), "calm: the lamp goes out in one step"); await run("EBBTIDE.EVENTS.tvoff()"); await sleep(200); ok(await run("EBBTIDE.G.flash === 0"), "calm: no white screen"); await shot("calm");
    }
    if (all || rest.includes("flash")) { // light of the whole picture, 20 times a second, through the start, the lamp and the second start
      await page(1366, 768); const seen = await run(`(async () => { const E = EBBTIDE, c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d", { willReadFrequently: true }), out = [], take = (s) => { for (let i = 0; i < s * 20; i++) { E.step(.05); E.paint(); g.drawImage(document.getElementById("glass"), 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let v = 0; for (let j = 0; j < d.length; j += 4) v += .2126 * (d[j] / 255) ** 2.2 + .7152 * (d[j + 1] / 255) ** 2.2 + .0722 * (d[j + 2] / 255) ** 2.2; out.push(v / 256); } }; E.hold(); E.boot(); take(9); E.begin(); for (const l of ["go in", "search coat", "light lamp"]) E.enter(l); E.G.say.at = 9; E.EVENTS.lampout(); take(5); E.EVENTS.tvoff(); take(10); return out; })()`);
      let most = 0; for (let i = 0; i + 20 <= seen.length; i++) { let n = 0, low = seen[i], high = seen[i], way = 0; for (const v of seen.slice(i, i + 20)) { low = Math.min(low, v); high = Math.max(high, v); if (way <= 0 && v - low > .1) { n++; way = 1; high = v; low = v; } else if (way >= 0 && high - v > .1) { n++; way = -1; low = v; high = v; } } most = Math.max(most, n); } ok(most <= 6, `flash: at most ${most} changes of light in one second (three flashes are six)`);
    }
    if (all || rest.includes("flat")) { // a browser without WebGL 2
      await send("Page.addScriptToEvaluateOnNewDocument", { source: `{ const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return kind === "webgl2" ? null : get.call(this, kind, ...more); }; }` });
      await page(1366, 768); ok(await run("document.createElement('canvas').getContext('webgl2') === null"), "flat: there is no WebGL 2"); await key("x"); await sleep(100); await type("go in"); ok(await until("S.room !== 'landing'", 4000), "flat: the game answers"); await sleep(3000); await shot("flat"); await run("EBBTIDE.go('bench')"); await sleep(500); await shot("flat_bench");
    }
    console.log(problems.length ? `PROBLEMS:\n${problems.join("\n")}` : "console: no errors, no outside requests"); if (problems.length) process.exitCode = 1;
    finished = true;
  });
}
let finished = false;
process.on("exit", () => { if (!finished) { console.error("FAIL the browser went away before the end"); process.exitCode = 1; } }); // else a closed socket ends node with 0
main().catch((e) => { console.error(e); process.exit(1); });
