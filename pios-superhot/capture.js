"use strict";
/* Captures in headless Chrome, and the whole story by keyboard and by finger.
   States are set through window.CALAIX, which is not part of the machine.
   Usage: node pios-superhot/capture.js <out-dir> [state ... | story | phone | calm] */
const fs = require("node:fs"), path = require("node:path"), CORE = require("./core.js"), { solve } = require("./capture.solve.js");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: node pios-superhot/capture.js <out-dir> [state ... | story | phone | calm]"); process.exit(2); }
const clockAt = (h, m) => `A.now = new Date(2016, 1, 25, ${h}, ${m});`;
const STATES = {
  s1_new: `${clockAt(21, 34)} A.at(1); A.files("", "spider.exe");`,
  s1_call: `${clockAt(15, 19)} A.at(0); A.files("", "off.exe"); A.run(1.4);`,
  s1_letters: `${clockAt(20, 29)} A.at(3); A.files("LETTERS", "1987-09.txt");`,
  s1_setup: `${clockAt(21, 34)} A.at(3); A.files("SETUP", "Glow");`,
  s1_cellar: `${clockAt(21, 34)} A.at(3); A.files("", "CELLAR");`,
  s1_picture: `A.show("picture", "boat", "PICTURES");`, moon: `A.show("picture", "moon", "PICTURES");`, candle: `A.show("picture", "candle", "PICTURES");`,
  paper: `A.show("paper", "1988-02.txt", "LETTERS"); A.run(9, .1);`,
  s2_checks: `A.show("boot"); A.run(4);`, s2_mark: `A.show("boot"); A.run(9);`,
  s3_enter: `A.at(0); A.show("line"); for (let i = 0; i < 400 && A.view.said.length < 4; i++) { A.run(.1); if (A.view.script[A.view.i]?.[0] === "y") A.key("Enter"); } while (A.view.script[A.view.i][0] !== "y") A.run(.1); for (let i = 0; i < 30; i++) A.key("x"); A.view.rest = .3; A.paint();`,
  s3_empty: `A.at(0); A.show("line"); for (let i = 0; i < 400 && A.view.said.length < 4; i++) { A.run(.1); if (A.view.said.length < 4 && A.view.script[A.view.i]?.[0] === "y") A.key("Enter"); } while (A.view.script[A.view.i][0] !== "y") A.run(.1); A.view.rest = .1; A.paint();`,
  s4_red: `A.at(2); A.show("line"); while (A.view.i < 2) { A.run(.1); if (A.view.script[A.view.i]?.[0] === "y") A.key("Enter"); } A.run(2.6);`,
  s4_over: `A.at(5); A.show("line"); while (!A.view.over) { A.run(.1); if (A.view.script[A.view.i]?.[0] === "y") A.key("Enter"); } A.run(.4);`,
  s4_both: `A.at(2); A.show("line"); while (A.view.i < 4) { A.run(.1); if (A.view.script[A.view.i]?.[0] === "y") A.key("Enter"); } A.run(4);`,
  s4_word: `A.at(3); A.show("lock"); document.querySelector("#word").value = "MARINERA"; A.view.tick(); A.view.t = .3; A.paint();`,
  s4_no: `A.at(3); A.show("noise", "NO BOAT OF THAT NAME", ["lock"]); A.run(.3);`,
  s4_hole: `A.at(2); A.show("cut", "hole", ["line"], "WHO IS THERE"); A.run(1.2);`,
  s5_blocks: `A.at(1); A.files("", "spider.exe"); A.paint(); A.show("cut", "open", ["spider", 0, ""], "opening"); A.run(.78, .02);`,
  s5_ring: `A.at(1); A.files("", "spider.exe"); A.paint(); A.show("cut", "open", ["spider", 0, ""], "opening"); A.run(1.35);`,
  s5_static: `A.at(1); A.show("cut", "open", ["spider", 0, ""], "opening"); A.run(3);`,
  s6_thin: `A.at(1); A.show("spider", 0, ""); for (const d of ${JSON.stringify(solve(CORE.WALLS[0]).slice(0, -1))}) A.key({ U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight", ".": " " }[d]); A.view.won(); A.run(.5, .02);`,
  s6_heavy: `A.at(1); A.show("spider", 0, ""); for (const d of ${JSON.stringify(solve(CORE.WALLS[0]).slice(0, -1))}) A.key({ U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight", ".": " " }[d]); A.view.won(); A.run(2.1, .02);`,
  spider: `A.at(4); A.show("spider", 1, "CELLAR"); for (let i = 0; i < 8; i++) A.key("ArrowUp"); A.paint();`,
  lamps: `A.show("lamps", 0, "GAMES"); A.paint();`,
};

async function main() {
  const { sleep, withChrome } = await import("../tools/chrome.mjs");
  fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (w, h, { calm = false, clear = true } = {}) => {
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 }); await send("Emulation.setTouchEmulationEnabled", { enabled: w < 500 });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
      await open("/pios-superhot/"); if (clear) { await run("localStorage.clear()"); await open("/pios-superhot/"); } await sleep(250);
    };
    const shot = async (name, clip) => { const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(r.data, "base64")); console.log(`cap_${name}.png`); };
    const ok = (v, what) => { console.log(`${v ? "ok  " : "FAIL"} ${what}`); if (!v) process.exitCode = 1; };
    const until = async (cond, ms = 30000) => { for (let t = 0; t < ms; t += 50) { if (await run(`(() => { const A = CALAIX, V = A.view; return !!(${cond}); })()`)) return true; await sleep(50); } return false; };
    const CODES = { Enter: 13, Escape: 27, Tab: 9, " ": 32, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 };
    const key = async (k, modifiers = 0) => { const text = k === "Enter" ? "\r" : k.length === 1 ? k : undefined; await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: CODES[k] ?? k.toUpperCase().charCodeAt(0), modifiers, text }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: CODES[k] ?? k.toUpperCase().charCodeAt(0), modifiers }); };
    const tap = async (x, y, touch) => { if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); await sleep(60); };
    const ARROW = { U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight", ".": " " };

    const picked = wanted.filter((w) => STATES[w]), rest = wanted.filter((w) => !STATES[w]);
    // The glass alone, 1920 × 1080, as in the stills: the bar and the text under it are out of the picture.
    const all = !wanted.length;
    if (picked.length || all) {
      await page(1920, 1080); await run(`{ const s = document.createElement("style"); s.textContent = ".site-bar, details { display: none !important } .machine { height: 100vh }"; document.head.append(s); }`); await sleep(200);
      for (const name of picked.length ? picked : Object.keys(STATES)) { await run(`{ const A = CALAIX; A.stop(); A.saved().step = 0; ${STATES[name]} A.paint(); }`); await sleep(60); await shot(name); }
    }

    if (all || rest.includes("story")) { // the whole story with nothing but keys, from a fresh visit
      await page(1366, 768);
      ok(await run("document.activeElement.id === 'screen'"), "story: the keyboard is in the machine from the start");
      await key("Tab"); ok(await run("!document.activeElement.closest('.site-bar') && !!document.activeElement.closest('main')"), "story: the first Tab stays inside the tribute"); await key("Enter"); ok(await run("location.pathname === '/pios-superhot/' && document.querySelector('details').open"), "story: and Enter opens its help"); await key("Enter"); await key("Tab", 8); ok(await run("document.activeElement.id === 'screen'"), "story: Shift and Tab go back");
      await key("Enter"); await key("Enter"); ok(await until("V.name === 'files'"), "story: Enter goes to the drawers"); ok(await until("V.call"), "story: somebody calls"); await shot("story_call"); await key("Enter");
      const talk = async (name) => { ok(await until("V.name === 'line'"), `story: ${name}`); for (let i = 0; i < 1500; i++) { const now = await run("(() => { const v = CALAIX.view; if (v.name !== 'line') return 'gone'; const m = v.script[v.i]; return m?.[0] !== 'y' ? 'wait' : v.typed >= m[1].length ? 'send' : 'type'; })()"); if (now === "gone") break; if (now === "wait") await sleep(60); else await key(now === "send" ? "Enter" : "k"); } };
      const climb = async (n) => { ok(await until(`V.name === 'spider' && V.n === ${n}`), `story: wall ${n + 1}`); for (const d of solve(CORE.WALLS[n])) await key(ARROW[d]); ok(await until("V.name === 'words'"), `story: wall ${n + 1} is climbed`); };
      await talk("Berta"); ok(await run("CALAIX.saved().step === 1 && CALAIX.view.list()[CALAIX.view.at].name === 'spider.exe'"), "story: the file is there and chosen"); await shot("story_file");
      await key("Enter"); ok(await until("V.name === 'cut' && V.t > 2.2"), "story: blocks and static"); await climb(0); await sleep(300); await shot("story_words"); ok(await until("V.name === 'cut'", 9000), "story: the words end by themselves"); await talk("the keeper");
      ok(await run("CALAIX.saved().step === 3 && CALAIX.view.name === 'files'"), "story: the spider is gone, the cellar shut"); await shot("story_shut"); await key("Enter"); ok(await run("CALAIX.view.name === 'lock' && document.activeElement.id === 'word'"), "story: the cellar asks for a word");
      for (const c of "berta") await key(c); await key("Enter"); ok(await until("V.name === 'noise'"), "story: a wrong word"); ok(await until("V.name === 'lock' && V.wrong"), "story: and a hint"); await shot("story_hint"); for (const c of "garsa") await key(c); await key("Enter"); ok(await until("V.name === 'files' && V.path === 'CELLAR'"), "story: the right word opens it");
      await key("Enter"); await sleep(150); await key("x"); await climb(1); await sleep(100); await key("Enter"); await sleep(150); await key("x"); await climb(2); await key("Enter"); await talk("the keeper gives in"); await shot("story_last");
      await key("Enter"); await sleep(100); await key("x"); await sleep(100); await shot("story_end"); await key("Enter"); ok(await run("CALAIX.saved().step === 7"), "story: every drawer is open"); await key("Escape"); await sleep(100); await shot("story_open");
      await page(1366, 768, { clear: false }); ok(await run("CALAIX.saved().step === 7"), "story: the place in the story is still there after a reload");
      await run("document.querySelector('#again').click()"); ok(await run("CALAIX.saved().step === 0 && CALAIX.view.name === 'boot' && document.activeElement.id === 'screen'"), "story: Start again forgets it");
    }
    for (const [w, h] of all || rest.includes("phone") ? [[360, 740], [1440, 900]] : []) {
      const touch = w < 500, tag = touch ? "finger" : "mouse", at = async (c, r) => { const [x, y] = await run(`CALAIX.cellPoint(${c}, ${r})`); await tap(x, y, touch); }, row = async (name) => at(5, 1 + await run(`CALAIX.view.list().findIndex((f) => f?.name === ${JSON.stringify(name)})`)), wide = async () => ok(await run("document.documentElement.scrollWidth <= innerWidth"), `${tag}: no sideways scroll (${await run("CALAIX.view.name")})`), snap = async (n) => { if (touch) { await run("CALAIX.paint()"); await shot(`phone_${n}`); } };
      await page(w, h); await wide(); await at(10, 10); await snap("boot"); await at(10, 10); ok(await until("V.name === 'files'"), `${tag}: a press goes to the drawers`); await sleep(100); await snap("files"); await until("V.call"); await snap("call");
      const [cc, cr] = await run("[CALAIX.tube.C / 2, 10]"); await at(cc, cr); ok(await until("V.name === 'line'"), `${tag}: a press answers the line`); for (let i = 0; i < 600 && await run("CALAIX.view.name === 'line'"); i++) { await at(10, 10); if (i === 40) await snap("line"); } ok(await run("CALAIX.saved().step === 1"), `${tag}: presses write and send`);
      await until("V.t > .5"); await at(5, 1); await until("V.name === 'cut'", 3000); await sleep(100); await at(10, 10); ok(await until("V.name === 'spider'"), `${tag}: a press opens the game`); await snap("spider");
      for (const d of solve(CORE.WALLS[0])) { if (touch) { const [x, y] = await run(`(() => { const b = document.querySelector('#pad [data-key=${JSON.stringify(ARROW[d])}]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`); await tap(x, y, true); } else { const [px, py] = await run("(() => { const v = CALAIX.view, p = v.place(); return [p[0] + v.game.x, p[1] + v.game.y]; })()"); const [dx, dy] = { U: [0, -2], D: [0, 2], L: [-3, 0], R: [3, 0], ".": [0, 0] }[d]; await at(px + dx, py + dy); } }
      ok(await until("V.name === 'words'"), `${tag}: the wall is climbed`); await sleep(1900); await snap("words"); await at(10, 10); await sleep(1500); await snap("hole"); await wide();
      for (const [what, code] of [["red", STATES.s4_red], ["cellar", STATES.s1_cellar], ["picture", STATES.s1_picture], ["paper", STATES.paper], ["setup", STATES.s1_setup], ["lamps", STATES.lamps], ["static", STATES.s5_static], ["no", STATES.s4_no]]) if (touch) { await run(`{ const A = CALAIX; A.stop(); ${code} A.paint(); }`); await snap(what); await wide(); }
      await run("CALAIX.go(); CALAIX.at(3); CALAIX.show('lock')"); await at(cc, (await run("CALAIX.view.top()")) + 6); ok(await run("document.activeElement.id === 'word'"), `${tag}: a press on the box brings the keyboard`); await snap("word");
      await run("CALAIX.show('lamps', 0, 'GAMES')"); const was = await run("CALAIX.view.game.on[0]"); await at(...await run("(() => { const p = CALAIX.view.place(); return [p[0] + 2, p[1] + (CALAIX.tube.C < 60 ? 0 : 1)]; })()")); ok(await run("CALAIX.view.game.on[0]") !== was, `${tag}: a press turns a lamp`);
      await run("CALAIX.files('SETUP', 'Sound')"); await sleep(500); await at(5, 4); ok(await run("document.querySelector('#sound').ariaPressed === 'true'"), `${tag}: sound turns on`);
    }
    if (all || rest.includes("calm")) {
      await page(1366, 768, { calm: true }); ok(await run("CALAIX.view.t >= 7.2"), "calm: the start is whole at once"); await run("CALAIX.at(1); CALAIX.show('cut', 'open', ['spider', 0, ''], 'opening spider.exe')"); await sleep(200); ok(!/[█▓▒]/.test(await run("CALAIX.text()")), "calm: no static"); await shot("calm_cut");
      await run("CALAIX.show('words', 0, '', new (CALAIX.CORE.Spider)(CALAIX.CORE.WALLS[0]))"); await sleep(200); const a = await run("document.querySelector('#screen').toDataURL()"); await sleep(1300); ok(a === await run("document.querySelector('#screen').toDataURL()"), "calm: the words stand still"); await shot("calm_words");
    }
    if (all || rest.includes("flash")) { // light of the whole glass, 30 times a second, in the brightest part
      await page(1366, 768); const seen = await run(`(async () => { const A = CALAIX, c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d", { willReadFrequently: true }), out = []; A.stop(); A.at(1); A.files("", "spider.exe"); A.paint(); const all = (sec) => { for (let i = 0; i < sec * 30; i++) { A.run(1 / 30, 1 / 30); g.drawImage(document.querySelector("#screen"), 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k] * .21 + d[k + 1] * .72 + d[k + 2] * .07; out.push(s / 256 / 255); } }; A.show("cut", "open", ["spider", 0, ""], "x"); all(8); const v = A.view; for (const d of ${JSON.stringify(solve(CORE.WALLS[0]))}) A.key({ U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight", ".": " " }[d]); all(9); return out; })()`);
      let most = 0; for (let i = 0; i + 30 <= seen.length; i++) { let n = 0, low = seen[i], high = seen[i], way = 0; for (const v of seen.slice(i, i + 30)) { low = Math.min(low, v); high = Math.max(high, v); if (way <= 0 && v - low > .1) { n++; way = 1; high = v; } else if (way >= 0 && high - v > .1) { n++; way = -1; low = v; } } most = Math.max(most, n); } ok(most <= 6, `flash: at most ${most} changes of light in any second (three flashes are six)`);
    }
    console.log(problems.length ? `PROBLEMS:\n${problems.join("\n")}` : "console: no errors, no outside requests"); if (problems.length) process.exitCode = 1;
  });
}
main().catch((e) => { console.error(e); process.exit(1); });
