"use strict";
/* node ghostbusters-frozen-empire/test.js            the rules, then the page in one headless Chrome, with real keys, a real mouse and real touches
   node ghostbusters-frozen-empire/test.js --rules    only the rules
   The page's clock is moved on by the test, so nothing waits for it. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { Bench, GUESTS, GRID, ALARM } = require("./works.js"), { THINGS, SAYS, HINTS, GLASS } = require("./words.js"), { Screen, RAMP, HIGH } = require("./screen.js"), { DOTS, GHOST } = require("./things.js"), { BIG, SMALL } = require("./type.js");
let count = 0;
const done = (name) => { count++; console.log("ok   " + name); }, test = (name, f) => { f(); done(name); };
const bench = (job = 0, phase = "find") => { const said = [], b = new Bench((k) => said.push(k)); b.phase = phase; b.job = job; b.said = said; return b; };
const seek = (b) => { for (let i = 0; i < 60 && b.phase === "find"; i++) { b.look(...b.guest.spots[b.spot]); b.step(.5); } assert.equal(b.phase, "ball"); };
const knock = (b, gap = 1) => { for (let i = 0; i < 3; i++) { b.step(gap); b.knock(); } b.step(1.2); };

test("the frame finds it: warmer and colder are true, and the hint always leads there", () => {
  for (let job = 0; job < 3; job++) for (const from of [[0, 0], [6, 0], [0, 6], [6, 6]]) {
    const b = bench(job); b.look(...from); const far = b.far;
    for (let i = 0; i < 14 && b.way.length; i++) { const was = b.far, [dx, dy] = { left: [-1, 0], right: [1, 0], higher: [0, -1], lower: [0, 1] }[b.way[0]]; b.look(b.win[0] + dx, b.win[1] + dy); assert.ok(b.far < was); assert.match(b.said.at(-1), /warmer|close|here/); }
    assert.ok(b.on); if (far > 3) { b.look(...from); assert.equal(b.said.at(-1), "colder"); }
  }
  const b = bench(); b.look(-3, 99); assert.deepEqual(b.win, [0, GRID - 1]);
});
test("the first one stays; the others move once when they are half found, and what was found is kept", () => {
  const moves = GUESTS.map((_, job) => { const b = bench(job); seek(b); return b.said.filter((s) => s === "moved").length; }); assert.deepEqual(moves, [0, 1, 1]);
  const b = bench(1); b.look(...b.guest.spots[0]); b.step(3); assert.equal(b.spot, 1); assert.equal(b.on, false); b.step(60); assert.equal(b.found, 50);
});
test("three knocks open it, but only slowly", () => {
  const b = bench(0, "ball"); b.knock(); b.knock(); assert.equal(b.knocks, 0); assert.equal(b.said.at(-1), "quick"); knock(b, .5); assert.equal(b.phase, "ball"); knock(b); assert.equal(b.phase, "coax"); assert.equal(b.power, 0);
});
test("in the bracket it comes, below it waits, above it goes back a little", () => {
  const b = bench(0, "coax"); b.set(b.calm); b.step(4); const p = b.prog; assert.ok(p > 25, p); b.set(10); b.step(4); assert.equal(Math.round(b.prog - p) <= 1, true); const q = b.prog; b.set(56); b.step(2); assert.ok(b.prog < q); assert.equal(b.phase, "coax"); b.set(38); b.step(12); assert.equal(b.phase, "out"); assert.equal(b.want, 0);
});
test("too much power frightens it: let go in time and it comes back; otherwise it goes inside, and the evening still goes on", () => {
  const b = bench(0, "coax"); b.set(38); b.step(6); b.set(100); b.step(1.5); assert.equal(b.phase, "fright"); const p = b.prog; b.set(0); b.step(1.2); assert.equal(b.phase, "coax"); assert.ok(p - b.prog < 6);
  b.set(38); b.step(3); b.set(100); b.step(1.5); b.step(ALARM + .2); assert.equal(b.phase, "gone"); assert.equal(b.set(80), false, "the lever is locked"); b.step(4); assert.equal(b.phase, "coax"); assert.ok(b.prog >= 0); b.set(38); b.step(20); assert.equal(b.phase, "out");
});
test("the second breathes: a lever that stands still is not enough, one that follows is; also in steps, with less motion", () => {
  const b = bench(1, "coax"); b.set(42); b.step(11); assert.ok(b.prog < 75, b.prog); for (const still of [false, true]) { const c = bench(1, "coax"); c.still = still; for (let i = 0; i < 60 && c.phase === "coax"; i++) { c.set(c.calm); c.step(.4); } assert.equal(c.phase, "out"); assert.equal(c.frights, 0); }
});
test("the third comes only when nobody pulls", () => {
  const b = bench(2, "coax"); b.set(b.calm); b.step(20); assert.equal(b.prog, 0); assert.ok(b.said.includes("stares")); b.set(0); b.step(14); assert.equal(b.phase, "out"); assert.ok(b.said.includes("alone"));
});
test("a whole evening: three guests, three homes, one end", () => {
  const b = new Bench(); b.start(); b.step(2.5); for (let j = 0; j < 3; j++) { assert.equal(b.job, j); seek(b); knock(b); for (let i = 0; i < 80 && b.phase === "coax"; i++) { b.set(b.alone ? 0 : b.calm); b.step(.4); } b.home(9); assert.equal(b.phase, "out"); b.home(j); b.next(); } assert.equal(b.phase, "end"); assert.deepEqual(b.homes, [0, 1, 2]);
});
test("every word has its letters, every state its text, every home its week later", () => {
  for (const g of GUESTS) { const t = THINGS[g.id]; assert.equal(t.homes.length, 3); assert.equal(new Set(t.homes.flat()).size, 6); assert.ok(t.out.toUpperCase().includes(g.name)); assert.ok(DOTS[g.id].length > 500 && GHOST[g.id].dots.length > 300); for (const k of ["find", "coax"]) assert.ok(SAYS[k][g.id]); assert.ok(HINTS.coax[g.id]); }
  for (const s of Object.values(GLASS).flat()) for (const l of s) assert.ok(l === " " || BIG[l], l); for (const l of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-/(){}=<>:%*") assert.ok(SMALL[l], l); for (const l of "0123456789DONE%") assert.ok(BIG[l]);
});
test("the places of the frames: curve of the glass and back, the scale, the bar", () => {
  const s = new Screen(() => ({ getContext() {} })); for (const narrow of [false, true]) { s.fit(narrow ? 354 : 1350, narrow ? 442 : 992, narrow); for (const p of [[290, 465], [600, 577], [60, 700]]) { const q = s.from(...s.at(...p)); assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < .5); } }
  assert.equal(Math.round(HIGH(100)), 230); assert.equal(HIGH(0), 724); assert.ok(Math.abs(RAMP(14) - .265) < .01 && Math.abs(RAMP(96) - .96) < .02);
});
const src = ["index.html", "style.css", "type.js", "things.js", "works.js", "words.js", "screen.js", "app.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replace(/docs\/ghostbusters-frozen-empire\.\w+/g, "");
test("nothing of the film in the page, no request to another place, sound off", () => {
  assert.doesNotMatch(src, /ghostbust|frozen|\becto|spengler|grooberson|\blars\b|nadeem|garraka|slimer|proton|parapsych|paranormal|containment|\bibm\b|sony|columbia|territory|ionic|extraction|overload|chamber|initiali[sz]ing|power failure/i);
  assert.doesNotMatch(src, /https?:\/\/|fetch\(|XMLHttp|import\(|@import|refs\//); assert.match(src, /id="sound" aria-pressed="false"/); assert.match(src, /<title>[^<]+ · fiction-os<\/title>/);
});
if (process.argv.includes("--rules")) { console.log(`${count} tests passed`); return; }

/* ---------- the page ---------- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs");
  const giveUp = setTimeout(() => { console.error("FAIL Chrome did not answer in 50 s"); process.exitCode = 1; process.emit("SIGTERM", "SIGTERM"); }, 50000); giveUp.unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const CODES = { Enter: 13, Tab: 9, " ": 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, h: 72 }, WAY = { left: "ArrowLeft", right: "ArrowRight", lower: "ArrowDown", higher: "ArrowUp" };
    const key = async (...ks) => { for (const k of ks) for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k === " " ? "Space" : k, windowsVirtualKeyCode: CODES[k], text: type === "keyDown" ? { Enter: "\r", " ": " ", h: "h" }[k] : undefined }); };
    const until = async (e) => { for (let i = 0; i < 400; i++) { if (await run(e)) return; await new Promise((r) => setTimeout(r, 15)); } throw new Error("never: " + e); };
    const focus = () => run("document.activeElement.id || document.activeElement.textContent || document.activeElement.tagName"), text = (id) => run(`document.getElementById('${id}').textContent`), B = (e) => run("COAX.bench." + e), go = (s) => run(`COAX.advance(${s})`), inside = () => run("document.querySelector('main').contains(document.activeElement)");
    const size = (width, height, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }), start = async () => { await open("/ghostbusters-frozen-empire/"); await run("COAX.hold()"); };
    /* mean colour of a part of the glass, in units */
    const colour = (x, y, w, h) => run(`(() => { const v = document.getElementById("view"), s = COAX.screen, [a, b] = s.at(${x}, ${y}), d = v.getContext("2d").getImageData(a, b, ${w} * s.k, ${h} * s.k).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) m[j] += d[i + j]; return m.map((n) => Math.round(n * 4 / d.length)); })()`);

    await size(1440, 900); await start();
    assert.equal(await focus(), "stage"); await key("Tab"); assert.equal(await focus(), "act"); assert.ok(await inside()); await key("Enter"); assert.equal(await B("phase"), "warm"); done("a fresh visit, no click before: the first Tab is on the key of the desk, and Enter switches COAX on");
    await start(); await key("Enter"); assert.equal(await B("phase"), "warm"); assert.equal(await focus(), "stage"); await go(2.5); assert.equal(await B("phase"), "find"); done("Enter without Tab does the same");

    /* a whole evening with the keys alone */
    const find = async () => { for (let i = 0; i < 40 && await B("phase") === "find"; i++) { const w = await B("way"); if (w.length) await key(WAY[w[0]]); else await go(1); } assert.equal(await B("phase"), "ball"); };
    const knocks = async () => { for (let i = 0; i < 3; i++) { await go(1); await key(i ? "Enter" : " "); } await go(1.2); assert.equal(await B("phase"), "coax"); };
    await key("h"); assert.match(await text("say"), /^Try (further (left|right)|lower|higher)/); await find(); await key("Enter", "Enter"); assert.match(await text("say"), /Too quick/); await knocks();
    for (let i = 0; i < 9; i++) await key("ArrowUp"); await go(1); assert.equal(await B("mood"), "comes"); assert.equal(await run("document.getElementById('power').value"), "36"); const pot = await colour(200, 380, 180, 190);
    for (let i = 0; i < 14; i++) await key("ArrowUp"); await go(1.2); assert.equal(await B("phase"), "fright"); assert.match(await text("act"), /Let go!/); const [r, g, b] = await colour(230, 384, 600, 3); assert.ok(r > 180 && g > 130 && b < 110, "the frame of the warning is yellow: " + [r, g, b]); await key("Enter"); await go(2.5); assert.equal(await B("phase"), "coax");
    for (let i = 0; i < 9; i++) await key("ArrowUp"); await go(13); assert.equal(await B("phase"), "out"); await go(3); assert.equal(await focus(), "A bread bin"); const blue = await colour(850, 460, 110, 130), amber = await colour(200, 380, 180, 190); assert.ok(blue[2] > blue[0] + 40, "the guest is blue: " + blue); assert.ok(amber[0] > amber[2] + 60 && pot[2] > amber[2], "the empty toaster is amber: " + amber);
    await key("ArrowDown", "Enter"); assert.equal(await B("homes[0]"), 1); assert.match(await text("say"), /waltz/); assert.equal(await focus(), "act"); await key("Enter"); assert.equal(await B("job"), 1); done("the first guest by keyboard: find, knock, lift, fright, let go, out; the focus goes to the homes and back to the key");
    await find(); await knocks(); for (let i = 0; i < 90 && await B("phase") === "coax"; i++) { const d = await run("COAX.bench.calm - COAX.bench.want"); if (Math.abs(d) > 4) await key(d > 0 ? "ArrowUp" : "ArrowDown"); else await go(.4); } assert.equal(await B("frights"), 0); assert.equal(await focus(), "A hot-water bottle"); await key("Enter", "Enter");
    await find(); await knocks(); await key("ArrowUp"); await go(3); assert.equal(await B("prog"), 0); await key("h"); assert.match(await text("say"), /nobody pulls/); await key("Enter"); await go(14); assert.equal(await B("phase"), "out"); assert.equal(await focus(), "Back in the clock"); await key("Enter", "Enter"); assert.equal(await B("phase"), "end"); assert.equal(await focus(), "act"); assert.equal(await run("document.querySelectorAll('#log li').length"), 3); assert.match(await text("log"), /eleven minutes/);
    await key("Enter"); assert.equal(await B("phase"), "off"); done("the second and the third; at the end the three homes, and the same key begins again");

    /* The answer to a key, with everything painted again. The best of seven: other work on the machine can only make one longer. */
    const slow = await run(`(() => { COAX.to("coax", 1, { prog: 60 }); const all = []; for (let i = 0; i < 7; i++) { const t = performance.now(); document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })); COAX.screen.key = ""; COAX.draw(); document.getElementById("view").getContext("2d").getImageData(0, 0, 1, 1); all.push(performance.now() - t); } return Math.min(...all); })()`); assert.ok(slow < 500, slow + " ms"); done(`a key that changes the whole picture is answered in ${Math.round(slow)} ms, the best of seven`);

    /* mouse on the glass */
    const at = (x, y) => run(`(() => { const v = document.getElementById("view"), r = v.getBoundingClientRect(), [a, b] = COAX.screen.at(${x}, ${y}); return [r.x + a * r.width / v.width, r.y + b * r.height / v.height]; })()`), mouse = async (type, [x, y], buttons = 1) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 }), click = async (p) => { await mouse("mousePressed", p); await mouse("mouseReleased", p, 0); };
    await run('COAX.to("find", 0)'); await click(await at(290 + 2 * 34, 470 + 30)); assert.equal(await B("on"), true); await go(5); assert.equal(await B("phase"), "ball"); for (let i = 0; i < 3; i++) { await click(await at(290, 465)); await go(1.1); } assert.equal(await B("phase"), "coax");
    await mouse("mousePressed", await at(600, 700)); await mouse("mouseMoved", await at(600, HIGH(38))); await mouse("mouseReleased", await at(600, HIGH(38)), 0); assert.ok(Math.abs(await B("want") - 38) < 2); await click(await at(900, 400)); assert.ok(Math.abs(await B("want") - 38) < 2, "beside the scale nothing happens"); done("mouse: press where it hides, knock on the ball, pull the green dot along the scale");

    /* at rest nothing is drawn */
    await run('COAX.to("ball", 0); COAX.release()'); assert.equal(await run("COAX.resting"), false); await run("COAX.advance(26)"); await until("COAX.resting"); const rest = await run("(async () => { const n = COAX.pictures; await new Promise((r) => setTimeout(r, 300)); return COAX.pictures - n; })()"); assert.equal(rest, 0); await key("h"); assert.equal(await run("COAX.resting"), false); await run("COAX.hold()"); done("half a minute after the last touch no picture is drawn, and a key wakes it");

    /* 360 px, fingers, less motion */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await size(360, 740, true); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await start();
    const fits = () => run("[document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll('#desk button, #desk input')].filter((e) => e.checkVisibility()).filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.height < 44 || e.scrollWidth > e.clientWidth + 1; }).map((e) => e.textContent || e.id)]"), tap = async ([x, y]) => { assert.ok(y > 0 && y < 740, "in sight: " + y); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }, middle = (q) => run(`(() => { const r = document.querySelector("${q}").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    assert.deepEqual(await fits(), [0, []]); await tap(await middle("#act")); await until("COAX.bench.phase === 'warm'"); await go(2.5); await tap(await at(290 - 132 + 68, 500)); await until("COAX.bench.on"); await go(5); for (let i = 1; i <= 3; i++) { await tap(await middle("#act")); await until(`COAX.bench.knocks === ${i}`); await go(1.1); } assert.equal(await B("phase"), "coax");
    const [lx, ly] = await run("(() => { const r = document.getElementById('power').getBoundingClientRect(); return [r.x + 12 + (r.width - 24) * .38, r.y + r.height / 2]; })()"); await tap([lx, ly]); await until("COAX.bench.want > 30 && COAX.bench.want < 46"); await go(13); assert.equal(await B("phase"), "out"); assert.deepEqual(await fits(), [0, []]); await tap(await middle("#homes button:nth-child(3)")); await until("COAX.bench.homes[0] === 2"); assert.deepEqual(await fits(), [0, []]);
    const same = await run("(() => { const v = document.getElementById('view'), f = () => v.getContext('2d').getImageData(0, 0, v.width, v.height).data.reduce((n, x) => (n * 31 + x) | 0, 7), a = f(); COAX.advance(2.3); return a === f(); })()"); assert.ok(same); done("360 px, fingers, less motion: everything fits and is in sight, the dots stand still");
    assert.deepEqual(problems, []); done("no error in the console and no request to another place");
  });
  clearTimeout(giveUp); console.log(`${count} tests passed`);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
