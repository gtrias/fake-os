"use strict";
/* DOM-stub test for terminator-t800-vision/app.js — covers the interaction
   the page declares: the reply menu (its own run, the visitor taking the bar,
   choosing by key and pointer), the code columns (the hex dump is checked by
   running it on a small 6502), the disc, the range lines, the address book,
   navigation, freeze and reduced motion.
   Run: node terminator-t800-vision/test.js
   No jsdom on purpose: the repo has no dependencies and no build step. */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html"), css = read("style.css");
const sources = [read("scenes.js"), read("app.js")];

class ClassList {
  constructor() { this.set = new Set(); }
  add(...c) { c.forEach((x) => this.set.add(x)); }
  remove(...c) { c.forEach((x) => this.set.delete(x)); }
  contains(c) { return this.set.has(c); }
  toggle(c, on = !this.set.has(c)) { this.set[on ? "add" : "delete"](c); return on; }
}
class El {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.listeners = {}; this.attrs = {}; this.hidden = false;
    this.classList = new ClassList(); this._text = "";
    this.style = { setProperty(k, v) { this[k] = String(v); } };
  }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._text = String(v); this.children = []; }
  get className() { return [...this.classList.set].join(" "); }
  set className(v) { this.classList.set = new Set(String(v).split(/\s+/).filter(Boolean)); }
  appendChild(c) { this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener(t, fn) { (this.listeners[t] ??= []).push(fn); }
  fire(t, e = {}) { (this.listeners[t] || []).forEach((fn) => fn(e)); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 518 }; }
  getContext() { return null; }
  closest(sel) { return sel.split(", ").includes(this.tagName) ? this : null; }
  blur() {}
}

/* a page load; timers run by hand on a virtual clock */
function load({ calm = false } = {}) {
  const ids = {};
  for (const m of html.matchAll(/ id="([^"]+)"/g)) ids[m[1]] = new El("div");
  let now = 0, serial = 0, timers = [];
  const win = { listeners: {}, addEventListener(t, fn) { (this.listeners[t] ??= []).push(fn); },
    matchMedia: (q) => ({ matches: calm && q.includes("reduced-motion") }) };
  const context = vm.createContext({
    window: win, console, requestAnimationFrame() {}, setInterval() {},
    setTimeout: (fn, ms) => { timers.push({ id: ++serial, at: now + ms, fn }); return serial; },
    clearTimeout: (id) => { timers = timers.filter((t) => t.id !== id); },
    document: { body: new El("body"), createElement: (t) => new El(t),
      getElementById: (id) => { assert.ok(ids[id], `index.html has no #${id}`); return ids[id]; } },
  });
  sources.forEach((s) => vm.runInContext(s, context));
  const run = (ms) => {
    const end = now + ms;
    for (;;) {
      const next = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!next) break;
      timers = timers.filter((t) => t !== next);
      now = next.at;
      next.fn();
    }
    now = end;
  };
  const press = (key, target) => {
    let stopped = false;
    win.listeners.keydown.forEach((fn) => fn({ key, target, preventDefault() { stopped = true; } }));
    return stopped;
  };
  return { C: win.CARMINE, $: ids, run, press, body: context.document.body, waiting: () => timers.length };
}

/* ---- S1: the machine runs its menu alone and picks the fifth reply ---- */
{
  const { C, $, run, press } = load();
  const seen = [];
  assert.strictEqual(C.view, "s1");
  assert.strictEqual(C.phase, "typing");
  for (let t = 0; t < 6000 && C.phase !== "said"; t += 10) { run(10); if (C.lit !== seen.at(-1)) seen.push(C.lit); }
  assert.deepStrictEqual(seen, [-1, 0, 1, 2, 3, 4], "the bar goes down row by row and stops on the fifth");
  assert.strictEqual($.s1Said.textContent, C.REPLIES[4]);
  run(300);
  assert.ok($.s1Opts.hidden && $.s1Head.hidden && !$.s1Said.hidden, "the chosen reply stays alone");

  press("Enter"); /* knock again */
  assert.strictEqual(C.phase, "typing");
  assert.ok(!$.s1Opts.hidden && $.s1Said.hidden);
}

/* ---- S1: the visitor takes the bar, by key and by pointer ---- */
{
  const { C, $, run, press } = load();
  run(2100);
  press("ArrowUp");
  const row = C.lit;
  run(10000);
  assert.strictEqual(C.phase, "scan", "once touched, the machine waits");
  assert.strictEqual(C.lit, row);
  press("1"); assert.strictEqual($.s1Said.textContent, C.REPLIES[0], "digit picks its row");
  press("k");
  press("ArrowDown"); /* while the menu is still being written */
  assert.ok(C.lit >= 0 && C.phase === "scan");
  C.takeOver(0); press("ArrowUp");
  assert.strictEqual(C.lit, 5, "the bar wraps");
  const opt = $.s1Opts.children[2];
  opt.fire("pointermove", { movementX: 0, movementY: 0 });
  assert.strictEqual(C.lit, 5, "a pointer at rest does not take the bar");
  opt.fire("pointermove", { movementX: 3, movementY: 0 });
  assert.strictEqual(C.lit, 2);
  opt.fire("click");
  assert.strictEqual($.s1Said.textContent, C.REPLIES[2]);
  press("2");
  assert.strictEqual($.s1Said.textContent, C.REPLIES[2], "a reply once said is not replaced");
}

/* ---- S2: every column shows the same program, and the program works ---- */
{
  const { C, $, run, press } = load();
  press("F2");
  assert.strictEqual(C.view, "s2");
  const lines = () => $.s2Shot.children[0].children;
  assert.ok(lines()[0].classList.contains("off"), "columns grow line by line");
  run(200);
  assert.ok(!lines()[0].classList.contains("off") && lines().at(-1).classList.contains("off"));
  run(4000);
  assert.ok(!lines().at(-1).classList.contains("off"));

  /* memory from the dump as shown */
  const mem = new Uint8Array(65536);
  let bytes = 0;
  for (const l of C.dumpLines()) {
    const m = /^\d+  ([0-9A-F]{4})  ([0-9A-F ]+)$/.exec(l);
    if (m) m[2].split(" ").forEach((b, i) => { mem[parseInt(m[1], 16) + i] = parseInt(b, 16); bytes++; });
  }
  assert.strictEqual(C.dumpLines()[0], "136  7200  A0 27");
  /* a 6502 with the instructions the routine uses */
  function execute(peakColumn) {
    mem[0xfa] = 0x00; mem[0xfb] = 0x20; mem[0x06] = 0x00; mem[0x07] = 0x30; mem[0x08] = 0xff; mem[0x09] = 0; mem[0xfc] = 0;
    for (let i = 0; i < 40; i++) mem[0x2000 + i] = i === peakColumn ? 200 : 10 + i;
    let pc = 0x7200, A = 0, X = 0, Y = 0, c = 0, z = 0, n = 0, steps = 0;
    const turns = [], nz = (v) => { z = +(v === 0); n = v >> 7; return v; };
    const ind = (p) => mem[p] + 256 * mem[p + 1] + Y;
    const jump = (yes) => { const d = mem[pc++]; if (yes) pc += (d << 24) >> 24; };
    for (;;) {
      assert.ok(++steps < 2000, "the routine ends");
      const op = mem[pc++];
      if (op === 0xa0) Y = nz(mem[pc++]);
      else if (op === 0xa2) X = nz(mem[pc++]);
      else if (op === 0xa9) A = nz(mem[pc++]);
      else if (op === 0xa5) A = nz(mem[mem[pc++]]);
      else if (op === 0xb1) A = nz(mem[ind(mem[pc++])]);
      else if (op === 0x91) mem[ind(mem[pc++])] = A;
      else if (op === 0x85) mem[mem[pc++]] = A;
      else if (op === 0x84) mem[mem[pc++]] = Y;
      else if (op === 0xc5) { const v = mem[mem[pc++]]; c = +(A >= v); nz((A - v) & 255); }
      else if (op === 0xc0) { const v = mem[pc++]; c = +(Y >= v); nz((Y - v) & 255); }
      else if (op === 0xe9) { const v = A - mem[pc++] - (1 - c); c = +(v >= 0); A = nz(v & 255); }
      else if (op === 0xe6) { const a = mem[pc++]; mem[a] = nz((mem[a] + 1) & 255); }
      else if (op === 0x88) Y = nz((Y - 1) & 255);
      else if (op === 0xc8) Y = nz((Y + 1) & 255);
      else if (op === 0x38) c = 1;
      else if (op === 0x18) c = 0;
      else if (op === 0x90) jump(!c);
      else if (op === 0x10) jump(!n);
      else if (op === 0xf0) jump(z);
      else if (op === 0xd0) jump(!z);
      else if (op === 0x4c) pc = mem[pc] + 256 * mem[pc + 1];
      else if (op === 0x20) { assert.strictEqual(mem[pc] + 256 * mem[pc + 1], 0x7500); turns.push(X); pc += 2; }
      else if (op === 0x60) return { column: mem[0xfd], turns, frame: mem[8] + 256 * mem[9], copy: mem.slice(0x3000, 0x3028) };
      else assert.fail(`opcode ${op.toString(16)} at ${(pc - 1).toString(16)}`);
    }
  }
  const left = execute(4), middle = execute(20), right = execute(33);
  assert.deepStrictEqual([left.column, middle.column, right.column], [4, 20, 33], "finds the brightest column");
  assert.deepStrictEqual([left.turns, middle.turns, right.turns], [[1], [], [2]], "turns left, stays, turns right");
  assert.strictEqual(right.frame, 0x100, "the frame count carries");
  assert.deepStrictEqual([...right.copy], [...mem.slice(0x2000, 0x2028)], "keeps the line");

  /* the sum table adds up the object file it names */
  assert.strictEqual(C.CODE.flatMap((l) => l.bytes).length, bytes, "the dump misses no byte");
  const sums = C.sumLines();
  assert.strictEqual(parseInt(sums[6].trim().split(/\s+/)[0], 16), C.OBJECT.slice(0, 80).reduce((a, b) => a + b));
  assert.strictEqual(sums.length, 6 + 17 + 1);
  assert.strictEqual(parseInt(sums.at(-1).split(":")[1], 16), C.OBJECT.length);

  press("ArrowRight"); assert.strictEqual(C.shot, 1);
  assert.strictEqual($.s2Shot.children.length, 2, "a cut clears the shot before");
  press(" "); press(" "); press(" ");
  assert.strictEqual(C.shot, 0, "the last cut goes back to the first shot");
  press("ArrowLeft"); assert.strictEqual(C.shot, 3);
  $.deck.children[1].fire("click"); assert.strictEqual(C.shot, 0, "the button cuts too");
}

/* ---- S3: the disc tracks, obeys, and tracks again; the range lines open ---- */
{
  const { C, $, press } = load();
  press("F3");
  assert.ok(!$.disc.hidden && !$.ring.hidden && !$.runner.hidden);
  for (let i = 0; i < 200; i++) { C.advance(0.05); assert.ok(C.onTarget, "the disc keeps the runner inside"); }
  $.world.fire("pointermove", { clientX: 48, clientY: 26 });
  for (let i = 0; i < 20; i++) C.advance(0.05);
  assert.ok(C.manual && Math.abs(C.disc.x - 96) < 2 && Math.abs(C.disc.y - 52) < 2, "the disc goes to the pointer");
  assert.ok(!C.onTarget);
  for (let i = 0; i < 10; i++) press("ArrowLeft");
  for (let i = 0; i < 20; i++) C.advance(0.05);
  assert.ok(C.disc.x >= 0 && C.disc.x < 1, "the disc stops at the edge");
  press(" ");
  for (let i = 0; i < 60; i++) C.advance(0.05);
  assert.ok(!C.manual && C.onTarget, "Space gives it back to the machine");
  const gear = () => $.s3Gear.children.map((c) => c.className);
  assert.deepStrictEqual(gear(), ["compass", "sight", "code equates"]);
  press("3"); assert.deepStrictEqual(gear(), ["graph", "code routine"], "the graph takes the place of the others");
  press("2"); assert.deepStrictEqual(gear(), ["sight"], "and gives it back");
  press("1"); assert.deepStrictEqual(gear(), ["compass", "sight", "code equates"]);

  press("r");
  assert.ok(C.range && $.disc.hidden && !$.s3Marks.hidden && $.s3Gear.hidden);
  assert.strictEqual(C.markWidth(0, 0), 1, "far: full lines");
  assert.ok(C.markWidth(0, 0.3) < C.markWidth(4, 0.3), "the top line opens first");
  assert.ok(C.markWidth(4, 1) < 0.07, "near: only dashes");
  C.advance(0.5);
  const near = C.near;
  assert.ok(near > 0);
  press("ArrowDown"); assert.ok(C.near < near, "a step back");
  const held = C.near; C.advance(1); assert.strictEqual(C.near, held, "the visitor's distance is kept");
  for (let i = 0; i < 30; i++) press("ArrowUp");
  assert.strictEqual(C.near, 1);
  press("F1"); assert.ok($.disc.hidden, "no disc over the menu");
}

/* ---- S4: the handwriting is read in capitals ---- */
{
  const { C, $, press } = load();
  press("F4");
  const text = () => $.s4Read.children.map((c) => c.textContent);
  assert.deepStrictEqual(text(), [...C.BOOK[1].lines].map((l) => l.toUpperCase()));
  press("ArrowDown"); assert.strictEqual(C.entry, 2);
  press("ArrowDown"); assert.strictEqual(C.entry, 0);
  $.entries.children[2].fire("click");
  assert.deepStrictEqual(text(), [...C.BOOK[2].lines].map((l) => l.toUpperCase()));
  assert.ok($.entries.children[2].classList.contains("lit") && !$.entries.children[0].classList.contains("lit"));
}

/* ---- navigation, freeze, focused buttons, a cut stops old timers ---- */
{
  const { C, $, run, press, body, waiting } = load();
  $["tab-s2"].fire("click");
  assert.ok($["view-s1"].hidden && !$["view-s2"].hidden);
  assert.strictEqual($["tab-s2"].getAttribute("aria-selected"), "true");
  assert.strictEqual(body.className, "view-s2");
  run(10000);
  assert.strictEqual(C.phase, "typing", "the menu does not go on behind another screen");
  assert.strictEqual(waiting(), 0);
  press("p"); assert.ok(C.frozen && body.classList.contains("frozen"));
  press("F1"); assert.ok(body.classList.contains("frozen"), "freeze survives a change of screen");
  press("F2");
  const shot = C.shot;
  assert.strictEqual(press(" ", new El("button")), false, "a focused button keeps its own Space");
  assert.strictEqual(C.shot, shot);
  assert.strictEqual(press("z"), false, "other keys are left to the browser");
}

/* ---- reduced motion: everything is there at once and nothing is chosen ---- */
{
  const { C, $, press, waiting } = load({ calm: true });
  assert.strictEqual(C.phase, "scan");
  assert.strictEqual(C.lit, C.PICK);
  press("F2");
  assert.ok($.s2Shot.children[0].children.every((l) => !l.classList.contains("off")));
  press("F3");
  press("ArrowRight"); assert.strictEqual(C.disc.x, 1097, "the disc jumps, no glide");
  press("r"); assert.ok(C.near > 0);
  press("F4"); assert.strictEqual($.s4Read.children.length, 3);
  assert.strictEqual(waiting(), 0, "no timers");
}

/* ---- the page asks nothing of the network, and says nothing of the film ---- */
for (const s of [html, css, ...sources]) assert.doesNotMatch(s.replace(/http:\/\/www\.w3\.org\S*/g, ""), /https?:\/\/|@import/);
for (const m of css.matchAll(/url\("([^"]+)"\)/g)) assert.ok(fs.statSync(path.join(__dirname, m[1])).size > 0, m[1]);
{
  const { C } = load();
  const shown = [...C.REPLIES, ...C.dumpLines(), ...C.sumLines(), ...C.routineLines(), ...C.listingLines(), ...C.BOOK.flatMap((b) => b.lines)].join("\n").toUpperCase();
  for (const t of ["POSSIBLE RESPONSE", "OR WHAT", "GO AWAY", "COME BACK LATER", "KEY PERFECT", "OVLY", "AUXMOVE", "VTOC", "BIG BEAR", "9861"]) assert.ok(!shown.includes(t), t);
}

console.log("terminator-t800-vision/test.js: all assertions passed");
