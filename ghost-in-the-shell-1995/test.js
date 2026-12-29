"use strict";
/* Behaviour tests for LOOKOUT with a DOM stub: node ghost-in-the-shell-1995/test.js */

const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html"), appText = read("app.js"), shapesText = read("shapes.js");

/* ---- a small DOM: enough for the page, with a canvas that notes its texts ---- */
function load({ reduced = false } = {}) {
  const texts = [], sounds = [], frames = [];
  const context = () => new Proxy({ font: "" }, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === "fillText") return (s) => texts.push(String(s));
      if (/^create(Linear|Radial)Gradient$/.test(String(k))) return (...a) => { assert.ok(a.every(Number.isFinite), `gradient ${a}`); return { addColorStop() {} }; };
      return (...a) => { for (const v of a) if (typeof v === "number") assert.ok(Number.isFinite(v), `${String(k)} got ${v}`); };
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  class El {
    constructor(tag, id = "") { Object.assign(this, { tagName: tag.toUpperCase(), id, children: [], on: {}, attrs: {}, dataset: {}, style: {}, hidden: false, value: "", clientWidth: 592, clientHeight: 320, width: 300, height: 150 }); this.classList = { toggle() {} }; }
    set textContent(v) { this.words = String(v); this.children = []; }
    get textContent() { return (this.words || "") + this.children.map((c) => c.textContent).join(""); }
    getContext() { return this.c || (this.c = context()); }
    addEventListener(n, f) { (this.on[n] = this.on[n] || []).push(f); }
    fire(n, e = {}) { for (const f of this.on[n] || []) f({ target: this, preventDefault() {}, ...e }); }
    click() { doc.activeElement = this; this.fire("click"); }
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k]; }
    append(...c) { this.children.push(...c); }
    replaceChildren(...c) { this.children = c; }
    contains(e) { return this.children.includes(e); }
    focus() { doc.activeElement = this; } blur() { doc.activeElement = null; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 592, height: 320 }; }
  }
  const ids = {}, doc = new El("document");
  for (const [, tag, id] of html.matchAll(/<(\w+)[^>]*?\bid="([^"]+)"/g)) ids[id] = new El(tag, id);
  const tabs = [...html.matchAll(/data-tab="(\w+)"/g)].map(([, t]) => { const e = new El("button"); e.dataset.tab = t; return e; });
  ids.board.parentElement = new El("div"); ids.board.clientWidth = 1200;
  Object.assign(doc, { getElementById: (id) => ids[id] || assert.fail("no #" + id), createElement: (t) => new El(t), querySelectorAll: () => tabs, activeElement: null });
  class Audio { constructor() { this.currentTime = 0; this.destination = {}; } resume() {} createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x }; } createOscillator() { sounds.push(1); return { frequency: {}, connect: (x) => x, start() {}, stop() {} }; } }
  const win = { matchMedia: () => ({ matches: reduced }), addEventListener() {}, devicePixelRatio: 1, AudioContext: Audio };
  const box = vm.createContext({ window: win, document: doc, requestAnimationFrame: (f) => frames.push(f), console, performance });
  vm.runInContext(shapesText, box); vm.runInContext(appText, box);
  const G = win.LOOKOUT;
  const t = {
    G, ids, doc, tabs, texts, sounds,
    wait(sec, step = 1 / 30) { for (let s = 0; s < sec; s += step) G.tick(step); G.draw(); },
    key(k, target = doc, more = {}) { let stopped = false; for (const f of doc.on.keydown) f({ key: k, target, preventDefault() { stopped = true; }, ...more }); return stopped; },
    type(s) { for (const k of s) t.key(k); },
    down(x, y) { ids.screen.fire("pointerdown", { clientX: x, clientY: y, pointerId: 1 }); }, up() { ids.screen.fire("pointerup"); },
    button(label) { const b = ids.buttons.children.find((e) => e.textContent.startsWith(label)); assert.ok(b, `button ${label}`); b.click(); },
    drawn() { texts.length = 0; G.draw(); return texts.join("\n"); },
    menu() { t.wait(1); t.type("abcd"); t.key("Enter"); t.wait(.4); assert.strictEqual(G.con.phase, "menu"); },
  };
  return t;
}

/* ---- console: name by itself, password by the visitor ---- */
{
  const t = load(), { G } = t;
  assert.strictEqual(G.tab, "console");
  t.wait(.3); assert.ok(G.con.name < 5, "the name is written letter by letter");
  t.wait(1); assert.strictEqual(G.con.phase, "login"); assert.match(t.drawn(), /nuria/);
  assert.strictEqual(t.ids.passRow.hidden, false);
  t.key("Enter"); assert.strictEqual(G.con.phase, "login", "an empty password does not open");
  assert.match(t.ids.status.textContent, /empty/i);
  t.type("wxyz"); assert.strictEqual(G.con.dots, 4); assert.doesNotMatch(t.drawn(), /wxyz/, "the password is never shown");
  t.key("Backspace"); assert.strictEqual(G.con.dots, 3); t.key("Escape"); assert.strictEqual(G.con.dots, 0);
  t.ids.pass.value = "abc"; t.ids.pass.fire("input"); assert.strictEqual(G.con.dots, 3);
  t.key("Enter", t.ids.pass); assert.strictEqual(G.con.phase, "open"); assert.strictEqual(t.ids.pass.value, "");
  t.wait(.4); assert.strictEqual(G.con.phase, "menu");
}

/* ---- the button types four dots in one second and opens ---- */
{
  const t = load(), { G } = t; t.wait(1);
  t.button("Type it"); t.wait(.6); assert.strictEqual(G.con.dots, 2); t.wait(1.2); assert.strictEqual(G.con.phase, "menu");
}

/* ---- menu: five sensors, by arrows, number and pointer ---- */
{
  const t = load(), { G } = t; t.menu();
  const seen = t.drawn(); for (const m of ["NET-WORK", "OPTICAL", "PRESSURE", "THERMO", "SOUND"]) assert.ok(seen.includes(m), m);
  assert.strictEqual(G.con.pick, 2);
  t.key("ArrowDown"); assert.strictEqual(G.con.pick, 3); t.key("ArrowDown"); t.key("ArrowDown"); assert.strictEqual(G.con.pick, 0, "it wraps"); t.key("ArrowUp"); assert.strictEqual(G.con.pick, 4);
  t.key("5"); t.wait(1.2); assert.strictEqual(G.con.phase, "menu", "SOUND has no frame"); assert.strictEqual(G.con.flash, 0);
  t.down(300, 120); assert.strictEqual(G.con.pick, 1); t.key("3"); assert.strictEqual(G.con.pick, 1, "one choice at a time");
  t.wait(1.2); assert.strictEqual(G.con.phase, "door"); assert.strictEqual(G.con.lens, "optical");
  t.key("Escape"); t.down(300, 185); t.wait(1.2); assert.strictEqual(G.con.lens, "thermo");
  t.key("Escape"); t.down(100, 100); assert.strictEqual(G.con.flash, 0, "outside the lines nothing happens");
  t.key("Escape"); assert.strictEqual(G.con.phase, "greet");
}

/* ---- pressure: plan 4.5 s, replay 6.5 s, then search the record ---- */
{
  const t = load(), { G } = t; t.menu(); t.key("Enter"); t.wait(1.1); assert.strictEqual(G.con.phase, "plan");
  t.wait(4); assert.strictEqual(G.con.phase, "plan"); t.wait(.7); assert.strictEqual(G.con.phase, "bays");
  assert.strictEqual(t.ids.recordRow.hidden, false);
  let jumpedBack = false, before = 0; for (let i = 0; i < 190; i++) { G.tick(1 / 30); G.draw(); if (G.con.at < before) jumpedBack = true; before = G.con.at; }
  assert.ok(jumpedBack, "the clock jumps back once"); t.wait(.6); assert.strictEqual(G.con.play, false); assert.strictEqual(G.con.at, G.RECORD);
  assert.match(t.drawn(), /1945 k\.[\s\S]*2166 k\./);
  t.key("ArrowLeft"); assert.strictEqual(G.con.at, 89); t.key("ArrowRight"); t.key("ArrowRight"); assert.strictEqual(G.con.at, 90, "stops at the end");
  t.down(0, 200); assert.strictEqual(G.con.at, 0); t.key("ArrowLeft"); assert.strictEqual(G.con.at, 0, "stops at the start"); t.up();
  t.ids.record.value = "500"; t.ids.record.fire("input"); assert.strictEqual(G.con.at, 45);
  t.key(" "); assert.strictEqual(G.con.play, true);
  /* one person at the door, but the bay loses more than one step of weight */
  for (const b of G.BAYS) { assert.strictEqual(G.weight(b, 0), 0); assert.ok(G.most(b, 90) >= G.weight(b, 90)); }
  assert.strictEqual(G.clock(0).length, 8);
}

/* ---- map: a route along streets, a unit that follows it ---- */
{
  const t = load(), { G } = t; t.key("F2"); assert.strictEqual(G.tab, "map");
  const main = G.net.filter((n) => n.main).length; assert.ok(main > 1200 && main / G.net.length > .97, `streets are connected (${main} of ${G.net.length})`);
  assert.ok(G.map.path.length > 6); assert.strictEqual(G.map.drawn, 0); t.wait(1); assert.ok(G.map.drawn > .4 && G.map.drawn < .6, "two seconds to draw"); t.wait(1.2); assert.strictEqual(G.map.drawn, 1);
  t.down(480, 230); const [x, y] = G.map.target; assert.ok(Math.hypot(x - 480, y - 230) < 12);
  for (let i = 2; i < G.map.path.length - 2; i += 2) { const a = G.net.findIndex((n) => n.x === G.map.path[i] && n.y === G.map.path[i + 1]), b = G.net.findIndex((n) => n.x === G.map.path[i + 2] && n.y === G.map.path[i + 3]); assert.ok(G.net[a].to.some(([k]) => k === b), "each step is a street"); }
  t.key("Enter"); assert.strictEqual(G.map.moving, false, "it waits for the route"); t.wait(2.2); t.key("Enter"); assert.strictEqual(G.map.moving, true);
  t.key("ArrowLeft"); assert.deepStrictEqual([...G.map.target], [x, y], "no new target on the way"); t.wait(12); assert.strictEqual(G.map.travel, 1);
  t.key("ArrowLeft"); assert.ok(G.map.target[0] < x); t.key("ArrowDown"); t.key("u"); assert.strictEqual(G.map.unit, 1);
  /* a click anywhere gives a finite route */
  for (let i = 0; i < 60; i++) { t.down((i * 97) % 592, (i * 61) % 320); assert.ok(G.map.path.length >= 4 && G.map.path.every(Number.isFinite)); }
}

/* ---- globe, road, towers ---- */
{
  const t = load(), { G } = t; t.key("F2"); t.key("2"); assert.strictEqual(G.map.view, "globe");
  t.key("ArrowDown"); assert.strictEqual(G.map.mode, 1); t.key("Enter"); assert.strictEqual(G.map.view, "city");
  t.key("2"); t.down(500, 230); assert.strictEqual(G.map.view, "road"); assert.strictEqual(G.map.gap, 322);
  t.wait(2); assert.ok(G.map.gap < 321 && G.map.gap > 319, "one second each second"); assert.match(t.drawn(), /00:05:20/); assert.doesNotMatch(t.drawn(), /EVERY/);
  t.key(" "); t.wait(14); assert.strictEqual(G.map.gap, 0); assert.match(t.drawn(), /CLOSE {2}EVERY {2}LANE/); assert.match(t.drawn(), /00:00:00/);
  t.key("4"); assert.doesNotMatch(t.drawn(), /HAZARD/); t.wait(4); assert.match(t.drawn(), /HAZARD/);
  t.key(" "); const at = G.map.along; t.wait(1); assert.strictEqual(G.map.along, at, "it holds its position");
  t.key("2"); G.map.mode = 2; t.key("Enter"); t.wait(14); assert.strictEqual(G.map.view, "towers", "Auto goes on alone"); t.wait(12); assert.strictEqual(G.map.view, "city");
}

/* ---- scan ---- */
{
  const t = load(), { G } = t; t.key("F3"); t.wait(.8); assert.ok(G.scan.at > .3 && G.scan.at < .7); t.key(" "); const at = G.scan.at; t.wait(.5); assert.strictEqual(G.scan.at, at);
  t.key("ArrowRight"); assert.ok(Math.abs(G.scan.at - at - .02) < 1e-9); t.down(170, 100); assert.strictEqual(G.scan.at, 0); t.G.draw(); t.up();
  t.key(" "); t.wait(3.5); assert.strictEqual(G.scan.spots, 1); assert.strictEqual(G.scan.play, false); t.key(" "); assert.strictEqual(G.scan.at, 0, "again from the start");
}

/* ---- keyboard: a stroke lights three keys, a burst nine ---- */
{
  const t = load(), { G } = t; t.key("F4"); assert.strictEqual(t.ids.tube.hidden, true); t.wait(.1);
  const lit = () => G.KEYS.filter((k) => k.lit > 0); assert.strictEqual(lit().length, 0);
  assert.strictEqual(t.key("q"), true); assert.ok(lit().some((k) => k.name === "Q")); assert.strictEqual(lit().length, 3);
  t.wait(1); assert.strictEqual(lit().length, 0); assert.strictEqual(G.typing.split, 1);
  const k = G.KEYS.find((e) => e.name === "ENTER"); t.ids.board.fire("pointerdown", { offsetX: k.x + 5, offsetY: k.y + 5 }); assert.ok(k.lit > 0);
  t.button("Type fast"); G.tick(.02); assert.ok(lit().length >= 8); t.key("Escape"); t.wait(1.2); assert.strictEqual(G.typing.split, 0);
  assert.strictEqual(G.KEYS.length, 98); assert.strictEqual(new Set(G.KEYS.map((e) => e.name)).size, 98, "no key twice");
}

/* ---- keys left to the browser, focused buttons, sound ---- */
{
  const t = load(), { G } = t; t.wait(1);
  assert.strictEqual(t.key("Tab"), false); assert.strictEqual(t.key("r", t.doc, { ctrlKey: true }), false); assert.strictEqual(G.con.dots, 0);
  assert.strictEqual(t.key("Enter", t.tabs[0]), false, "Enter on a button is the button’s");
  t.type("ab"); t.key("Enter"); assert.strictEqual(t.sounds.length, 0, "silent until asked");
  t.ids.sound.click(); assert.ok(t.sounds.length > 0); assert.strictEqual(t.ids.sound.textContent, "Sound on"); t.ids.sound.click(); const n = t.sounds.length; t.key("F2"); assert.strictEqual(t.sounds.length, n);
}

/* ---- reduced motion: same use, no turning, no fast change ---- */
{
  const t = load({ reduced: true }), { G } = t; t.menu(); const spin = G.con.spin; t.wait(1); assert.strictEqual(G.con.spin, spin);
  t.key("F2"); G.tick(.02); assert.strictEqual(G.map.drawn, 1, "the route appears at once"); t.key("2"); t.wait(1); assert.strictEqual(G.map.turn, 0); t.key("3"); t.wait(1); assert.strictEqual(G.map.along, 0);
  t.key("F4"); t.button("Type fast"); let changes = 0, last = ""; for (let i = 0; i < 60; i++) { G.tick(1 / 30); const s = G.KEYS.map((k) => +(k.lit > 0)).join(""); if (s !== last) { changes++; last = s; } } assert.ok(changes <= 6, `${changes} changes in two seconds`);
}

/* ---- homage and own files only ---- */
{
  const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<title>.*<\/title>/, "");
  for (const s of [bare(html), bare(appText), bare(shapesText)]) assert.doesNotMatch(s, /ghost in the shell|section (no)?\s?9|puppet|project 2501|kusanagi|togusa|batou|aramaki|nakamura|willis|newport|global positioning|hunt(er|ing)|full course|skyscraper|ygoddess/i);
  for (const s of [html, appText, read("style.css")]) assert.doesNotMatch(s.replace(/http:\/\/www\.w3\.org\S*/g, ""), /https?:\/\//);
}

console.log("ghost-in-the-shell-1995/test.js: all assertions passed");
