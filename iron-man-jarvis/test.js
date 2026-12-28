"use strict";
/* DOM-stub test for iron-man-jarvis/app.js — covers what the page declares:
   the lock and its sheet, the gauges, the map, the climb past the record and
   the restart, marking and firing on the range, the lens, the hologram (drag,
   throw, join, wear), the glass keys, the drawing board, navigation, freeze
   and reduced motion.
   Run: node iron-man-jarvis/test.js
   No jsdom on purpose: the repo has no dependencies and no build step. */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html"), css = read("style.css");
const sources = [read("scenes.js"), read("app.js")];

class El {
  constructor(tag) { this.tagName = tag; this.children = []; this.listeners = {}; this.attrs = {}; this._text = ""; this.scrolls = []; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(" "); }
  set textContent(v) { this._text = String(v); this.children = []; }
  get classList() {
    const list = () => (this.attrs.class || "").split(/\s+/).filter(Boolean), save = (l) => { this.attrs.class = l.join(" "); };
    return { add: (c) => save([...new Set([...list(), c])]), remove: (c) => save(list().filter((x) => x !== c)), contains: (c) => list().includes(c) };
  }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  replaceChildren() { this.children = []; }
  remove() { this.parent.children = this.parent.children.filter((c) => c !== this); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, fn) { (this.listeners[t] ??= []).push(fn); }
  fire(t, e = {}) { (this.listeners[t] || []).forEach((fn) => fn({ preventDefault() {}, stopPropagation() {}, target: this, ...e })); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 400 }; }
  get clientWidth() { return 960; }
  scrollTo(o) { this.scrolls.push(o); }
  closest(sel) { return sel.split(", ").some((s) => s === this.tagName || (s === "[tabindex]" && this.attrs.tabindex !== undefined)) ? this : null; }
}
/* the page runs in its own realm: compare by value */
const same = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const walk = (e, out = []) => { out.push(e); e.children.forEach((c) => walk(c, out)); return out; };

function load({ calm = false } = {}) {
  const ids = {};
  for (const m of html.matchAll(/ id="([^"]+)"/g)) ids[m[1]] = new El(m[1].startsWith("tab-") ? "button" : "div");
  const win = new El("window");
  win.matchMedia = (q) => ({ matches: calm && q.includes("reduced-motion") });
  const context = vm.createContext({
    window: win, console, requestAnimationFrame() {},
    document: { createElement: (t) => new El(t), createElementNS: (_, t) => new El(t),
      getElementById: (id) => { assert.ok(ids[id], `index.html has no #${id}`); return ids[id]; } },
  });
  /* scenes.js sets window.SCENES; in a browser that is also a global name */
  vm.runInContext(sources[0], context); context.SCENES = win.SCENES;
  vm.runInContext(sources[1], context);
  const C = win.GREGAL;
  const press = (key, target) => { let stopped = false; win.listeners.keydown.forEach((fn) => fn({ key, target, preventDefault() { stopped = true; } })); return stopped; };
  const run = (s) => { for (let t = 0; t < s; t += .05) C.step(.05); };
  const named = (label) => walk(ids.stage).find((e) => e.attrs["aria-label"] === label && e !== ids.stage);
  const button = (label) => [...ids.shots.children, ...ids.deck.children].find((b) => b.textContent.startsWith(label));
  const pointer = (t, x, y, ms, extra) => ({ clientX: x / 2, clientY: y / 2, timeStamp: ms, ...extra });
  return { C, S: C.S, $: ids, press, run, named, button, win, pointer, says: () => ids.status.textContent };
}

/* ---- F1 harbour: the lock jumps, measures, and opens the sheet ---- */
{
  const { C, S, $, press, run, named, says } = load();
  assert.strictEqual(S.view + "/" + S.shot, "flight/harbour");
  assert.ok(S.boot < 1, "the visor starts by waking up"); run(2); assert.strictEqual(S.boot, 1, "in under two seconds");
  press("ArrowRight");
  assert.strictEqual(S.lock, 1); assert.match(says(), /Mole Light/);
  assert.match(C.R.fix[2].textContent, /----/, "no distance while it measures"); run(1);
  assert.match(C.R.fix[2].textContent, /1650/, "then the distance");
  assert.ok(Math.hypot(C.R.at[0] - 1160, C.R.at[1] - 440) < 1, "the ring reaches the object");
  press("Enter"); assert.ok(S.card); assert.match(C.R.sheet.textContent, /six seconds/);
  press("ArrowLeft"); assert.ok(!S.card, "a new object closes the old sheet"); assert.strictEqual(S.lock, 0);
  named("Flight 212").fire("click"); assert.strictEqual(S.lock, 2, "by pointer");
  named("Flight 212").fire("click"); assert.ok(S.card, "a second click opens the sheet");
  press("ArrowRight"); assert.strictEqual(S.lock, 0, "the round closes");

  const alt = S.alt; press("ArrowUp"); assert.ok(S.alt > alt && S.pitch > 0);
  press("h"); assert.ok(S.horizon); assert.strictEqual(S.pitch, 0, "the horizon lock levels the flight");
  named("Radar, next object").fire("click"); assert.strictEqual(S.lock, 1);
  const thrust = S.thrust; named("Power, next step").fire("keydown", { key: "Enter" }); assert.notStrictEqual(S.thrust, thrust);
  named("Suit check").fire("click"); assert.strictEqual(S.boot, 0);
  named("Map").fire("click"); assert.strictEqual(S.shot, "map");
  for (const g of ["Suit check", "Power, next step", "Horizon lock", "Radar, next object", "Map"]) assert.strictEqual(named(g).attrs.tabindex, "0");
  assert.ok($.stage.children.length > 0);
}

/* ---- F1 map: flights and their log ---- */
{
  const { C, S, press, named, says } = load();
  press("2"); assert.strictEqual(S.shot, "map");
  press("ArrowLeft"); assert.strictEqual(S.plane, C.FLIGHTS.length - 1, "round to the last flight");
  named("Flight MIS 40").fire("click"); assert.strictEqual(S.plane, 1);
  assert.match(C.R.sheet.textContent, /Mail, night service/); assert.match(says(), /2210 m/);
  const lit = C.R.log.filter((g) => g.attrs.opacity === "1").map((g) => g.textContent);
  same(lit.map((t) => /40/.test(t)), [true, true], "its two lines of the log light up");
  press("ArrowUp"); assert.strictEqual(S.spin, 10);
  press("Enter"); assert.strictEqual(S.shot + S.lock, "harbour2");
}

/* ---- F1 climb: past the record, ice, dark, and awake again ---- */
{
  const { C, S, press, run, says } = load();
  press("3");
  for (let i = 0; i < 40 && S.climb <= 1.1; i++) press("ArrowUp");
  assert.match(says(), /record/i);
  for (let i = 0; i < 6; i++) press("ArrowUp");
  run(1); assert.ok(!S.dead && +C.R.alarm.attrs.opacity > 0, "first the warning");
  run(3); assert.ok(S.dead, "then the visor goes dark"); assert.strictEqual(C.R.live.attrs.opacity, "0");
  const climb = S.climb; press("ArrowDown"); assert.strictEqual(S.climb, climb, "dark: no control answers");
  press("b"); assert.ok(!S.dead && S.climb < 1); run(3); assert.strictEqual(C.R.live.attrs.opacity, "1");
  for (let i = 0; i < 40; i++) press("ArrowUp"); run(1);
  for (let i = 0; i < 5; i++) press("ArrowDown"); run(5); assert.ok(!S.dead, "coming down in time avoids the ice");
}

/* ---- F2 range: marks, and paint only for marked targets ---- */
{
  const { C, S, $, press, run, named, says, pointer } = load();
  press("F2"); assert.strictEqual(S.shot, "range");
  press("f"); assert.match(says(), /No marked target/); assert.ok(S.boards.every((b) => !b.down));
  named("Figure 1").fire("click"); assert.strictEqual(S.boards[0].mark, "target");
  named("Figure 2").fire("click"); assert.strictEqual(S.boards[1].mark, "friend");
  press("f"); same([S.boards[0].down, S.boards[1].down, S.boards[2].down], [true, false, false]);
  assert.match(says(), /1 target down, 3 still standing/);
  $.stage.fire("pointermove", pointer("move", 1622, 278, 0)); press("Enter"); assert.strictEqual(S.boards[7].mark, "target", "pointer aims, Enter marks");
  press("ArrowRight"); same([...S.aim], [1670, 446], "the arrow goes to the next figure to the right");
  press("r"); assert.ok(S.auto && S.boards.every((b) => !b.mark && !b.down));
  run(16); same(S.boards.map((b) => b.mark), C.BOARDS.map((b) => b.kind), "left alone, the visor marks them all");
  press("f"); same(S.boards.map((b) => b.down), C.BOARDS.map((b) => b.kind === "target")); assert.match(says(), /range clear/);
}

/* ---- F2 valley: the lens ---- */
{
  const { S, $, press, button, says, pointer, C } = load();
  press("F2"); press("2");
  assert.match(C.R.info.textContent, /Sounding Rockets/);
  $.stage.fire("pointermove", pointer("move", 700, 200, 0)); assert.strictEqual(S.found, -1); assert.strictEqual(C.R.info.children.length, 0, "no sheet over bare stones");
  button("Next find").fire("click"); assert.strictEqual(S.found, 0);
  button("Next find").fire("click"); assert.match(says(), /Terraces/);
  const z = S.zoom; press("+"); assert.ok(S.zoom > z); for (let i = 0; i < 20; i++) press("-"); assert.strictEqual(S.zoom, 1.5, "zoom has a floor");
  for (let i = 0; i < 60; i++) press("ArrowLeft"); assert.strictEqual(S.lens[0], 0, "the lens stays in the picture");
  press("Enter"); assert.ok(!S.lensOn); assert.strictEqual(C.R.lens.attrs.opacity, "0");
}

/* ---- F3 hologram: drag, put down, throw, join, wear, bring back ---- */
{
  const { C, S, $, win, press, run, named, says, pointer } = load();
  press("F3");
  const [u, v] = C.onTable(1400, 1188); assert.ok(Math.abs(u - 1765) < 1e-6 && Math.abs(v - 795) < 1e-6, "the table plane meets its measured corner");
  const cap = named("cap"), at0 = C.placeOf(5);
  cap.fire("pointerdown", pointer("down", 1400, 500, 0));
  $.stage.fire("pointermove", pointer("move", 1300, 400, 1000)); win.fire("pointerup");
  same(C.placeOf(5).map(Math.round), [at0[0] - 100, at0[1] - 100].map(Math.round), "the part follows the hand");
  cap.fire("click"); run(1); assert.ok(!S.parts[5].gone, "a slow release puts it down");
  cap.fire("pointerdown", pointer("down", 1300, 400, 2000));
  $.stage.fire("pointermove", pointer("move", 1500, 380, 2050)); win.fire("pointerup"); run(2);
  assert.ok(S.parts[5].gone, "a quick one throws it away"); assert.match(says(), /Discarded: cap. 6 left/);
  named("collar").fire("focus"); press("Delete"); run(2); assert.ok(S.parts[6].gone);
  C.R.back.fire("pointerdown", pointer("down", 200, 200, 0)); $.stage.fire("pointermove", pointer("move", 420, 200, 100)); win.fire("pointerup");
  assert.ok(Math.abs(S.yaw - 1) < 1e-9, "dragging the empty space turns it");
  press("x"); run(2); assert.ok(S.apart < .01);
  press("h"); $.stage.fire("pointermove", pointer("move", 900, 300, 0)); run(1);
  assert.ok(Math.abs(C.placeOf(1)[0] - 900) < 60, "worn, it follows the hand");
  press("r"); assert.ok(S.parts.every((m) => !m.gone) && !S.worn); run(2); assert.ok(S.apart > .99);
}

/* ---- F3 glass keys work on the table ---- */
{
  const { C, S, press, run, named, says } = load();
  press("F3"); press("2"); assert.ok(!S.keysAwake); run(3); assert.ok(S.keysAwake, "the glass wakes up");
  named("THROW").fire("click"); assert.strictEqual(S.parts.filter((m) => m.gone).length, 1); assert.match(says(), /THROW/);
  named("JOIN").fire("click"); assert.strictEqual(S.wantApart, 0);
  assert.ok(press("q")); assert.ok(C.R.keyMap.q.classList.contains("down"));
  press("5"); assert.ok(C.R.keyMap["5"].classList.contains("down") && !C.R.keyMap.q.classList.contains("down"));
  assert.strictEqual(Object.keys(C.R.keyMap).length, 11 + 11 + 9 + 6);
  press("t"); assert.strictEqual(S.shot, "holo"); assert.ok(S.parts[0].gone, "the table remembers");
}

/* ---- F4 board ---- */
{
  const { C, S, $, win, press, named, says, pointer } = load();
  press("F4");
  press("ArrowLeft"); assert.strictEqual(S.node, C.NODES.length - 1);
  named("FL0099, keel").fire("click"); assert.match(says(), /keel/); assert.match(C.R.tags.textContent, /KEEL/);
  C.R.slide.fire("pointerdown", pointer("down", 369, 13, 0)); assert.ok(Math.abs(S.open - .5) < 1e-9);
  $.stage.fire("pointermove", pointer("move", 900, 300, 1)); assert.strictEqual(S.open, 1); win.fire("pointerup");
  $.stage.fire("pointermove", pointer("move", 0, 0, 2)); assert.strictEqual(S.open, 1, "released");
  press("o"); assert.strictEqual(S.open, 0);
}

/* ---- navigation, freeze, focused buttons ---- */
{
  const { S, $, press, button } = load();
  $["tab-table"].fire("click"); assert.strictEqual(S.view, "table"); assert.strictEqual($["tab-table"].attrs["aria-selected"], "true"); assert.strictEqual($["tab-flight"].attrs["aria-selected"], "false");
  button("2 Glass").fire("click"); assert.strictEqual(S.shot, "keys");
  press("F1"); press("p"); assert.ok(S.frozen); assert.strictEqual($.freeze.attrs["aria-pressed"], "true");
  assert.strictEqual(press("Enter", new El("button")), false, "a focused button keeps its own Enter"); assert.ok(!S.card);
  assert.strictEqual(press("z"), false, "other keys are left to the browser");
}

/* ---- reduced motion: no start-up, and every action lands at once ---- */
{
  const { C, S, press } = load({ calm: true });
  assert.strictEqual(S.boot, 1);
  press("ArrowRight"); same([...C.R.at], [1160, 440, 120]); assert.match(C.R.fix[2].textContent, /1650/);
  press("F2"); C.step(5); assert.ok(S.boards.every((b) => !b.mark), "the sight waits for the visitor");
  press("F3"); press("x"); assert.strictEqual(S.apart, 0); press("Delete"); assert.ok(S.parts[0].gone);
  press("2"); assert.ok(S.keysAwake);
  press("F1"); press("3"); for (let i = 0; i < 22; i++) press("ArrowUp"); assert.ok(!S.dead && C.R.alarm.attrs.opacity === "1"); for (let i = 0; i < 3; i++) press("ArrowUp"); assert.ok(S.dead, "without a clock the ice comes with the height");
}

/* ---- every shot draws finite numbers, asks nothing of the network, and names nothing of the film ---- */
for (const s of [html, css, ...sources]) assert.doesNotMatch(s.replace(/http:\/\/www\.w3\.org\S*/g, ""), /https?:\/\/|@import/);
assert.ok(fs.statSync(path.join(__dirname, "wide.woff2")).size > 0);
{
  const { C, $, run } = load();
  for (const [v, s] of [["flight", "harbour"], ["flight", "map"], ["flight", "climb"], ["field", "range"], ["field", "valley"], ["table", "holo"], ["table", "keys"], ["board", "pod"]]) {
    C.go(v, s); run(1);
    for (const e of walk($.stage)) for (const [k, a] of Object.entries(e.attrs)) assert.doesNotMatch(a, /NaN|undefined|Infinity/, `${s}: <${e.tagName} ${k}>`);
    const shown = $.stage.textContent + $.hint.textContent + $.deck.textContent;
    assert.doesNotMatch(shown, /jarvis|stark|iron ?man|jericho|blackbird|santa monica|\blax\b|audi|\bmark (ii|iii|2|3)\b|civilian|hostile/i, s);
  }
}

console.log("iron-man-jarvis/test.js: all assertions passed");
