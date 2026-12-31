"use strict";
/* Test for predator-thermal (WARMER). First the rules and the picture without a page; then one headless Chrome:
   a fresh visit by keyboard, the mouse, a whole evening by touch at 360 px without movement, the focus, the console.
   The page's own clock is moved by hand. Run: node predator-thermal/test.js     (without Chrome: --rules) */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), R = require("./round.js"), F = require("./forest.js"), E = require("./eye.js"), P = require("./people.js");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), passed = (what) => console.log("ok   " + what), pass = (g, s, calm) => { for (let i = Math.round(s * 20); i > 0; i--) R.tick(g, .05, calm); };
const ready = (night = 1) => { const g = R.fresh(night, 1); R.press(g); pass(g, R.COUNT + .1); return g; }, face = (g, id) => { R.turn(g, 0); g.to.az = g.az + R.away(g, id); pass(g, 2); };

/* ---- the count ---- */
{
  const g = R.fresh(); assert.equal(R.marks(g, "osk"), 0); assert.ok(!R.point(g)); R.lid(g); pass(g, 1); assert.ok(g.lid > .4 && g.lid < .6, "the lid needs two seconds"); pass(g, 1.2); assert.equal(g.lid, 1);
  assert.deepEqual(R.ORDER.map((id) => R.marks(g, id)), [6, 6, 6, 6]); assert.equal(R.see(g, "eyes"), false, "no look before the count"); R.press(g); const seen = []; for (let i = 0; i < 200 && g.stage === "count"; i++) { const m = R.ORDER.map((id) => R.marks(g, id)).join(""); if (m !== seen[seen.length - 1]) seen.push(m); R.tick(g, .05); }
  assert.equal(g.stage, "look"); assert.equal(seen[0], "6666"); assert.ok(seen.includes("5666") && seen.includes("0366") && seen.includes("0001"), seen.join()); assert.equal(seen.length, 24, "one mark after the other"); assert.equal(g.early, false);
  const h = R.fresh(2, 1); R.press(h); pass(h, 1); R.eyes(h); assert.equal(h.stage, "look"); assert.match(R.note(h), /early/);
} passed("the lid opens in 2 s; the marks of four windows go out one by one, a quarter of a second each");

/* ---- warmer, colder ---- */
for (let night = 1; night <= 40; night++) {
  const g = ready(night), places = ["osk", "hanne", "tibor", "sedge", "cow", "stone"].map((id) => g.at[id].place); assert.equal(new Set(places).size, 6, "nobody shares a place");
  for (const id of R.ORDER) { let last = 7; for (let d = 0; d <= 180; d += 5) { g.az = g.to.az = g.at[id].az + d; const m = R.marks(g, id); assert.ok(m <= last); last = m; if (!d) assert.equal(m, 6); } assert.equal(last, 0); g.az = g.to.az = g.at[id].az; assert.equal(R.target(g), id, `evening ${night}: ${id} can be pointed at`); }
} passed("a window has more marks the nearer its friend is, in 40 evenings; every friend can be pointed at");

/* ---- calls ---- */
{
  const g = ready(); face(g, "cow"); assert.equal(R.target(g), "cow"); assert.ok(R.point(g)); assert.equal(R.point(g), false, "one call at a time"); pass(g, 1); assert.ok(g.aim, "the bars need 1.8 s"); pass(g, 1); assert.equal(g.aim, null); assert.equal(g.stage, "look"); assert.match(R.note(g), /Marjoram/); assert.equal(g.found.length, 0);
  g.to.az = 92; pass(g, 2); assert.equal(R.target(g), null); R.point(g); pass(g, 2); assert.match(R.note(g), /Leaves/); assert.equal(g.calls, 2);
  face(g, "kettle"); assert.equal(R.target(g), "kettle"); R.point(g); pass(g, 2); assert.match(R.note(g), /left of it/); R.turn(g, -8.5); pass(g, 2); assert.equal(R.target(g), "tibor");
  R.point(g); pass(g, 2); assert.deepEqual(g.found, ["tibor"]); assert.equal(g.shot.kind, "face"); assert.ok(R.on(g)); face(g, "osk"); R.point(g); pass(g, 2); assert.equal(g.shot.kind, "pair"); R.on(g); face(g, "hanne"); R.point(g); pass(g, 2); assert.equal(g.shot.kind, "faces"); R.on(g);
  g.to.az = g.at.sedge.az + 7; pass(g, 2); assert.equal(R.target(g), null, "mud needs a window with six marks"); face(g, "sedge"); assert.match(R.note(g), /window is full/); R.point(g); pass(g, 2); assert.equal(g.shot.kind, "mud"); assert.equal(R.on(g), false, "not before the cloth"); for (let i = 0; i < 3; i++) { assert.equal(R.offer(g).act, "wipe"); R.wipe(g); } assert.equal(g.wipe, 1); assert.equal(R.offer(g).label, "Go to supper"); R.on(g); assert.equal(g.stage, "supper"); assert.match(R.note(g), /You called 7 times/);
} passed("a cow, a kettle and leaves are answered; the four are found; the mud comes off in three wipes; supper");

/* following the windows alone leads to the end, from every evening */
for (let night = 1; night <= 30; night++) { const g = ready(night); for (let i = 0; i < 400 && g.stage !== "supper"; i++) { const a = R.offer(g).act; if (a === "wipe") R.wipe(g); else if (a === "on") R.on(g); else if (R.left(g).some((id) => R.marks(g, id) === 6)) { R.point(g); pass(g, 2); } else { R.turn(g, 7); pass(g, 1); } } assert.equal(g.stage, "supper"); assert.ok(g.calls <= 6, `evening ${night}: ${g.calls} calls`); }
passed("turning right and pointing when a window is full finds everybody, in 30 evenings");

/* ---- the picture ---- */
{
  const seen = (o, table) => { const m = new Map(); for (const c of o) m.set(c, (m.get(c) || 0) + 1); return [...table].map((c) => m.get(c) || 0); }, bands = (kind) => new Set(E.TABLE[kind]), e = E.create(222, 125);
  E.clear(e); E.body(e, P.headOf("osk"), { at: [0, 0, .5], size: .1, zoom: 2.1, k: 1, rim: .95, soft: 1, cy: -3 }); const deep = e.warm.slice(); E.soften(e); E.develop(e, { bands: "near" }); const near = seen(e.out, bands("near")); assert.equal(near.length, 9); assert.ok(near.every((n) => n > 60), "every band is in a face " + near); assert.equal(near.reduce((a, b) => a + b), 222 * 125, "flat bands and nothing between");
  const at = (x, y) => deep[y * 222 + x]; assert.ok(at(111, 62) < .1, "a nose has no warmth"); assert.ok(Math.max(at(88, 50), at(92, 50)) > .75, "eyes are hot");
  E.clear(e); const blue = new Uint8Array(222 * 125), woods = F.make(); F.look(woods, e, blue, { az: 90, el: 0, zoom: 1 }); E.develop(e, { blue }); for (const c of new Set(e.out)) { const [r, g, b] = [c & 255, c >> 8 & 255, c >> 16 & 255]; assert.ok(b >= r && b >= g, "without warmth everything is blue or black"); } const mean = blue.reduce((a, b) => a + b) / blue.length; assert.ok(mean > 60 && mean < 200, "blue and black " + mean);
  assert.equal(E.bars(.3).length, 2); assert.equal(E.bars(1).length, 4); assert.equal(E.bars(1.4)[0].kind, "bar"); assert.equal(E.bars(1.55)[0].kind, "line"); assert.equal(E.bars(-1).length, 0); assert.ok(Math.abs(E.WHOLE - 1.83) < .01);
} passed("nine flat bands in a face, a cold nose, hot eyes; no warmth is blue and black; bars, then a line, in 1.8 s");

/* ---- what must stay out ---- */
const page = read("index.html"), all = [page.replace(/href="[^"]*"/g, ""), ...["people.js", "forest.js", "eye.js", "wrist.js", "round.js", "app.js", "style.css"].map(read)].join("\n");
assert.equal(/predator|yautja|\bavp\b|dutch|plasma|gauntlet|bio-?mask|schwarzenegger|mandible|\bhunt(?!er-gath)|\bkill|\bprey|\bweapon|winston/i.exec(all)?.[0], undefined, "a name of the film"); assert.equal(/https?:\/\/(?!www\.w3\.org)|XMLHttp|@import|refs\/|compare\//.exec(all)?.[0], undefined, "an address"); assert.match(page, /<title>[^<]* · fiction-os<\/title>/); assert.match(all, /let audio = null, on = false/); passed("no names of the film, nobody hunted, no addresses; sound is off");
if (process.argv.includes("--rules")) process.exit(0);

(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"), URL = "/predator-thermal/", limit = setTimeout(() => { console.error("FAIL Chrome does not answer: the page part of the test took more than 45 s"); process.exit(1); }, 45e3);
  await withChrome(async ({ send, run, open, problems }) => {
    const VK = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowRight: 39, F1: 112, F2: 113 }, key = async (k) => { const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
    const see = () => run(`(() => { const a = document.activeElement, g = WARMER.g, t = (i) => document.getElementById(i).textContent, vis = (i) => document.getElementById(i).checkVisibility(); return { on: a.id, body: a === document.body, bar: !!a.closest(".site-bar"), there: a.checkVisibility() && !a.disabled, stage: g.stage, view: g.view, az: g.to.az, zoom: g.to.zoom, found: g.found.length, wipe: g.wipe, goal: t("goal"), note: t("note"), act: t("do"), eyes: vis("eyes"), wrist: vis("wrist"), lit: [...document.querySelectorAll("#friends button")].map((b) => b.querySelectorAll(".lit").length), here: [...document.querySelectorAll("#friends button")].map((b) => b.classList.contains("here")), side: document.documentElement.scrollWidth - innerWidth }; })()`);
    const kept = (v) => { assert.ok(!v.body && !v.bar && v.there, "the focus is lost: " + v.on); assert.ok(v.side <= 0, "the page scrolls sideways"); return v; }, step = (s) => run(`WARMER.step(${s})`), size = (width, height, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await size(1000, 700);

    /* a fresh visit by keyboard: no click before */
    await open(URL); let v = kept(await see()); assert.equal(v.on, "do"); assert.ok(v.wrist && !v.eyes); await key("Tab"); v = kept(await see()); assert.equal(v.on, "ask-osk", "the first Tab goes on inside the tribute"); await key("Enter"); await run("WARMER.hold(); WARMER.sharp(120); WARMER.ready"); v = kept(await see()); assert.equal(v.stage, "press", "the first Enter opens the lid"); passed("document.activeElement: the first Tab and the first Enter of a fresh visit act inside the tribute");
    await step(2.1); await run("document.getElementById('window-tibor').focus()"); v = kept(await see()); assert.equal(v.on, "window-tibor"); await key("Enter"); v = kept(await see()); assert.equal(v.stage, "count"); assert.equal(v.on, "do", "the window is gone, and the focus goes on"); await step(3.1); v = await see(); assert.deepEqual(v.lit, [0, 0, 6, 6]); await step(3); v = kept(await see()); assert.equal(v.stage, "look"); assert.ok(v.eyes && !v.wrist);
    const took = await run(`Math.min(...[1, 2, 3].map(() => { const t = performance.now(); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })); document.activeElement.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft", bubbles: true })); WARMER.step(.05); return performance.now() - t; }))`); assert.ok(took < 500, `a key is answered in ${took} ms`); v = await see(); assert.equal(v.az, 30); await key("ArrowLeft"); await step(1.5); v = await see(); assert.equal(v.lit[0], 6); assert.match(v.note, /wide enough/);
    const colours = (id) => run(`(() => { const c = document.getElementById("${id}"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let red = 0, blue = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] > 120 && d[i + 2] < 70) red++; if (d[i + 2] > 90 && d[i] < 60 && d[i + 1] < 80) blue++; } return [red / d.length * 4, blue / d.length * 4]; })()`); let c = await colours("eyes"); assert.ok(c[0] > .001 && c[1] > .3, "somebody red in a blue forest " + c); await key("c"); await step(1); assert.ok((await colours("eyes"))[0] > c[0] * 1.8, "closer"); await key("c");
    await key("2"); v = kept(await see()); assert.match(v.note, /Hanne Loam, potter/); await key("2"); assert.match((await see()).note, /further (left|right)/); await key("F2"); v = kept(await see()); assert.ok(v.wrist); await key("F1"); assert.ok((await see()).eyes);
    await run("document.getElementById('do').focus()"); await key("Enter"); await step(1); assert.equal(await run("document.querySelectorAll('#mark .bar').length"), 4); await step(.6); assert.equal(await run("document.querySelectorAll('#mark .line').length"), 4); await step(.4); v = kept(await see()); assert.equal(v.found, 1); assert.match(v.goal, /Osk Fenn/); await key("Enter"); v = kept(await see()); assert.equal(v.stage, "look"); passed(`by keyboard: count, turn, ask, closer, wrist, point; the first friend is found (a key: ${Math.round(took)} ms)`);

    /* mouse */
    const mouse = (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 }), az = (await see()).az; await mouse("mousePressed", 600, 250); await mouse("mouseMoved", 500, 250); await mouse("mouseMoved", 400, 250); await mouse("mouseReleased", 400, 250); v = await see(); assert.ok(v.az > az + 8, "dragging to the left turns to the right"); await step(1); await mouse("mousePressed", 900, 250); await mouse("mouseReleased", 900, 250); assert.ok((await see()).az > v.az + 8, "a press turns there");
    await run("WARMER.run((g) => { g.az = g.to.az = g.at.sedge.az; })"); await run("document.getElementById('do').focus()"); await key("Enter"); await step(2); v = await see(); assert.equal(v.goal, "Nobody at all"); c = await colours("eyes"); assert.ok(c[1] > .2); for (let i = 0; i < 12 && (await see()).wipe < 1; i++) { await mouse("mousePressed", 300, 200); await mouse("mouseMoved", 700, 260); await mouse("mouseMoved", 300, 320); await mouse("mouseReleased", 300, 320); } v = kept(await see()); assert.equal(v.wipe, 1); assert.match(v.note, /Eleven summers/); passed("by mouse: drag and press to turn; rub the mud away");

    /* when nothing moves, nothing is drawn */
    await run("WARMER.run((g) => { g.t = 1e4; }); WARMER.go()"); await run("new Promise((ok, no) => { const t = performance.now(), look = () => !WARMER.running ? ok() : performance.now() - t > 6e3 ? no(new Error('it goes on drawing')) : setTimeout(look, 40); look(); })"); passed("without a visitor the picture stands still");

    /* a whole evening by touch, on a telephone, without movement */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await size(360, 740, true); await open(URL); await run("WARMER.hold(); WARMER.sharp(110); WARMER.ready");
    const tap = async (id) => { const [x, y] = await run(`(() => { const e = document.getElementById("${id}"); if (!e.checkVisibility() || e.disabled) throw new Error("not there: ${id}"); e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), p = [r.x + r.width / 2, r.y + r.height / 2]; if (!e.contains(document.elementFromPoint(...p))) throw new Error("covered: ${id}"); if (r.width < 43.5 || r.height < 43.5) throw new Error("small: ${id}"); return p; })()`); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return kept(await see()); };
    await tap("do"); await step(.05); assert.equal(await run("WARMER.g.lid"), 1, "no slow lid with reduced motion"); await tap("window-sedge"); await tap("do"); let calls = 0;
    for (let i = 0; i < 40; i++) { v = await see(); if (v.stage === "supper") break; if (v.act !== "Point here") { await tap("do"); continue; } if (v.lit.some((n, k) => n === 6 && !v.here[k])) { await tap("do"); await step(.75); calls++; } else { /* most of the way at once; the last nine degrees by touch */ await run("WARMER.run((g, R) => { g.az = g.to.az = g.at[R.left(g)[0]].az - 9; })"); await tap("turn-right"); await step(.05); } }
    v = kept(await see()); assert.equal(v.stage, "supper"); assert.match(v.note, new RegExp(`You called ${calls} times`)); v = await tap("do"); assert.equal(v.stage, "press"); assert.match(v.goal, /Evening 2/); passed("by touch at 360 px, without movement: a whole evening, and another one");
    assert.deepEqual(problems, [], "the console"); passed("no errors in the console");
  });
  clearTimeout(limit);
})().catch((e) => { console.error("FAIL", e.message || e); process.exit(1); });
