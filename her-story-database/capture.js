// Captures and real runs in headless Chrome: node her-story-database/capture.js <out-dir> [state …]
//        node her-story-database/capture.js --play <out-dir>
// --play goes the whole way with real keys, mouse and touch, at 1280 and at 360 px.
// Reduced motion is on for the still states. Fails on a console error, an
// exception or a request to another host.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "../tools/chrome.mjs";

const play = process.argv[2] === "--play";
const [out, ...wanted] = process.argv.slice(play ? 3 : 2);
if (!out) { console.error("usage: capture.js <out-dir> [state …]"); process.exit(2); }
const B = "const B = ESCOLTA, S = B.S, $ = (id) => document.getElementById(id), find = async (q) => { B.ask(q); await new Promise((r) => setTimeout(r, 950)); }, move = (n, x, y) => { $('w-' + n).style.left = x + 'rem'; $('w-' + n).style.top = y + 'rem'; }; B.close('text');";
// name: [script, width of the window]
const STATES = {
  "s1-flat": ["B.glare(false); await find('raft'); B.open('set');"],
  "s1-found": ["S.seen.push(0, 1, 4); await find('bell'); B.open('clock'); B.close('clock');"],
  "s1-steam": ["S.seen.push(0, 1, 3, 7, 15, 22); S.last = 22; S.session = [0, 4, 7, 11, 15]; S.tags[4] = 'Too cheerful?'; await find('raft'); move('main', 26.3, 15.4); B.open('check'); move('check', 74.6, 9.5); B.openClip(4); move('clip', .3, 29.6);"],
  "s1-query": ["B.ask('bell'); await new Promise((r) => setTimeout(r, 60));"],
  "s1-start": [""],
  "s2-clip": ["await find('raft'); B.openClip(20);"],
  "s3-player": ["B.openClip(15); B.start(); B.seek(5);"],
  "s4-check": ["B.open('check'); move('check', 29.8, .8); move('main', 34.8, 5.8);"],
  "s4-checked": ["for (let i = 0; i < 37; i += 2) S.seen.push(i); S.last = 8; B.open('check');"],
  "s4-manual": ["move('main', 34.8, 5.8); B.note('manual'); move('text', 25.8, 8.2);"],
  "s4-first": ["move('main', 34.8, 5.8); B.note('first'); move('text', 20.9, 15.7);"],
  "s4-bin": ["move('main', 34.8, 5.8); B.open('bin'); move('bin', 2.8, 44.6);"],
  "s4-game": ["move('main', 34.8, 5.8); B.open('game'); const G = B.game; for (const i of [19, 18, 17, 26, 34, 42, 21, 14]) if (B.flips(G.cells, i, G.who).length) { G.cells = B.put(G.cells, i, G.who); G.who = 3 - G.who; } G.who = 1; $('board').firstChild.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); move('game', 23, 23);"],
  "s4-clock": ["await find('raft'); B.open('clock');"],
  "s4-report": ["B.open('report');"],
  "s4-ending": ["S.answers = { where: '1', why: '3', light: '2', now: '0', lie: '3' }; B.open('report'); B.judge(); $('end-keep').click();"],
  "phone": ["", 360], "phone-note": [null, 360], "phone-found": ["await find('bell');", 360], "phone-clip": ["await find('bell'); B.openClip(3);", 360], "phone-player": ["B.openClip(3); B.start(); B.seek(4);", 360], "phone-check": ["B.open('check');", 360], "phone-game": ["B.open('game');", 360], "phone-bin": ["B.open('bin');", 360], "phone-report": ["B.open('report');", 360], "phone-set": ["B.open('set');", 360], "tablet": ["await find('bell');", 768], "phone-side": ["B.openClip(3); B.start(); B.seek(4);", 740],
};
const HEIGHT = { 360: 740, 768: 1024, 740: 360 };
mkdirSync(out, { recursive: true });

// The whole way, only with what a visitor can do.
async function journey({ send, run, open, problems }) {
  const until = async (expression, what) => { for (let i = 0; i < 400; i++) { if (await run(expression)) return; await sleep(50); } throw new Error("never happened: " + what); };
  const want = (pass, what) => { if (pass) console.log("  ok " + what); else { console.log("  FAIL " + what); problems.push(what); } };
  const key = async (name, text) => { const code = { Enter: 13, Tab: 9, Escape: 27, " ": 32, ArrowRight: 39, ArrowDown: 40 }[name] ?? 0; await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: name, windowsVirtualKeyCode: code, ...(text ? { text } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, windowsVirtualKeyCode: code }); await sleep(40); };
  const focus = () => run("document.activeElement.id || document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim()");
  const tabTo = async (label) => { for (let i = 0; i < 60; i++) { if ((await focus()).startsWith(label)) return; await key("Tab"); } throw new Error(`Tab never reaches "${label}"; focus is on ${await focus()}`); };
  const idle = () => until("document.getElementById('wait').hidden && ESCOLTA.result !== null", "the search");
  const shot = async (name) => writeFileSync(join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  const fresh = async () => { await open("/her-story-database/"); await run("localStorage.clear()"); await open("/her-story-database/"); await sleep(200); };

  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 768, deviceScaleFactor: 1, mobile: false }); await fresh();
  console.log("keyboard, 1280 px");
  want(await run("!document.getElementById('w-text').hidden") && await focus() === "Close the note", "the note is open");
  await key("Enter", "\r"); want(await focus() === "query", "Enter closes it; the field has the focus");
  await key("Enter", "\r"); want(await run("!document.getElementById('wait').hidden"), "Enter searches"); await idle();
  want(await run("document.getElementById('count').textContent") === "8 entries found. SHOWING THE OLDEST 5. 3 STAY HIDDEN.", "BELL: five of eight");
  await tabTo("Maud Tressick"); await key("Enter", "\r"); want(await focus() === "play", "a clip opens"); await key("Enter", "\r"); await sleep(700);
  want(await run("ESCOLTA.play && ESCOLTA.play.t > .3 && document.getElementById('sub').textContent.length > 5"), "it plays, with subtitles");
  await key(" ", " "); const at = await run("ESCOLTA.play.t"); await sleep(300); want(await run("ESCOLTA.play.t") === at, "Space stops it"); await key("ArrowRight"); want(await run("ESCOLTA.play.t") > at + 2, "the arrow moves it"); await key("Escape"); want(await run("!ESCOLTA.play"), "Esc goes back");
  await key("Escape"); want(await run("document.getElementById('w-clip').hidden"), "Esc closes the clip");

  for (const touch of [false, true]) {
    console.log(touch ? "touch, 360 px" : "mouse, 1280 px");
    await send("Emulation.setDeviceMetricsOverride", touch ? { width: 360, height: 740, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 768, deviceScaleFactor: 1, mobile: false }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await fresh();
    const press = async (selector) => {
      const p = await run(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, hit = document.elementFromPoint(x, y); return { x, y, ok: hit === e || e.contains(hit), hit: hit && (hit.id || hit.className) }; })()`);
      if (!p) throw new Error("not there: " + selector); if (!p.ok) throw new Error(`${selector} is covered by ${p.hit}`);
      if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
      else { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y }); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x: p.x, y: p.y }); }
      await sleep(120);
    };
    const look = async (words) => { await press("#query"); await run("document.getElementById('query').select()"); await send("Input.insertText", { text: words }); await press("#search [type=submit]"); await idle(); };
    await press("#w-text .x");
    for (const [words, n] of [["raft", 29], ["wind", 25], ["dead polishing", 34], ["red", 30], ["padlock", 32]]) {
      await look(words); await press(`#found [data-clip="${n}"]`); await press("#play"); await until("ESCOLTA.play && ESCOLTA.play.t > .2", "the clip plays"); await press("#pause"); await press("#eject"); await press("#w-clip .x");
    }
    want(await run("ESCOLTA.S.seen.length") === 5, "five searches, five clips that prove it");
    await press('[data-open="check"]'); await shot(touch ? "play-check-360" : "play-check"); await press("#w-check .x");
    await press('[data-open="report"]'); for (const [id, v] of [["where", 1], ["why", 3], ["light", 2], ["now", 0]]) await run(`(() => { const s = document.getElementById("ask-${id}"); s.value = "${v}"; s.dispatchEvent(new Event("change")); })()`);
    await press("#report [type=submit]"); want((await run("document.getElementById('verdict').textContent")).startsWith("4 of 5"), "four right answers: not yet");
    await run(`(() => { const s = document.getElementById("ask-lie"); s.value = "3"; s.dispatchEvent(new Event("change")); })()`); await press("#report [type=submit]"); await press("#end-keep");
    want((await run("document.getElementById('verdict').textContent")).includes("bun recipe"), "the report is filed"); await shot(touch ? "play-end-360" : "play-end"); await press("#w-report .x");
    if (!touch) {
      const before = await run("document.getElementById('w-main').getBoundingClientRect().x"), t = await run("(() => { const r = document.getElementById('t-main').getBoundingClientRect(); return [r.x + 60, r.y + 8]; })()");
      await send("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, x: t[0], y: t[1] }); await send("Input.dispatchMouseEvent", { type: "mouseMoved", button: "left", buttons: 1, x: t[0] + 90, y: t[1] + 20 }); await send("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", x: t[0] + 90, y: t[1] + 20 });
      want(Math.abs(await run("document.getElementById('w-main').getBoundingClientRect().x") - before - 90) < 2, "the window follows its title");
    }
    await press('[data-open="bin"]'); await press('[data-open="game"]'); await press("#board .can"); await until("ESCOLTA.game.who === 1 && ESCOLTA.game.cells.filter(Boolean).length === 6", "its turn"); want(true, "Turncoats answers"); await press("#w-game .x");
    await run("1"); await open("/her-story-database/"); await sleep(200); want(await run("ESCOLTA.S.seen.length") === 5 && await run("document.getElementById('w-text').hidden"), "the visit is kept after a reload");
    await press('[data-open="off"]'); await press("#again"); want(await run("ESCOLTA.S.seen.length") === 0, "start again clears it");
    want(await run("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll");
  }
}

await withChrome(async (tools) => {
  const { send, run, open, problems } = tools;
  if (play) await journey(tools);
  else {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    for (const [name, [script, width = 1512]] of Object.entries(STATES)) {
      if (wanted.length && !wanted.includes(name)) continue;
      const height = HEIGHT[width] ?? 1138;
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
      await open("/her-story-database/"); await run("localStorage.clear()"); await open("/her-story-database/"); await sleep(200);
      if (script !== null) await run(`(async () => { ${B} ${script} document.activeElement.blur(); })()`);
      await sleep(250);
      const r = width === 1512 ? await run("(() => { const r = document.getElementById('screen').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()") : { x: 0, y: 0, width, height };
      writeFileSync(join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", clip: { ...r, scale: 1 } })).data, "base64")); console.log(name, Math.round(r.width) + "×" + Math.round(r.height));
    }
  }
  if (problems.length) { console.error("PROBLEMS\n" + problems.join("\n")); process.exitCode = 1; }
});
