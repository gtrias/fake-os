"use strict";
/* DOM-stub test for star-wars-targeting-computer/app.js. Covers the run: the
   counter, the bars and the wall against the values measured on the frames,
   and the shot (early, on the mark, too late) by keyboard and pointer, with
   hold, display off and reduced motion.
   Run: node star-wars-targeting-computer/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const FPS = 24000 / 1001;
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

function load({ reduced = false } = {}) {
  class El {
    constructor(id) { this.id = id; this.attrs = {}; this.listeners = {}; this.dataset = {}; this.textContent = ""; this.width = 894; this.height = 568; this.lit = false; }
    get classList() { return { toggle: (c, on) => { this.lit = on; } }; }
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k]; }
    addEventListener(t, fn) { (this.listeners[t] ??= []).push(fn); }
    dispatch(t, ev) { (this.listeners[t] || []).forEach((fn) => fn(ev)); }
    getBoundingClientRect() { return { width: 894, height: 568 }; }
    getContext() { return ctx; }
    focus() { document.activeElement = this; }
    closest(sel) { return sel === "a, button" && this.isButton ? this : null; }
  }
  const drawn = [];
  const ctx = new Proxy({}, {
    get: (t, k) => k in t ? t[k] : k === "createRadialGradient" ? () => ({ addColorStop() {} })
      : k === "stroke" ? () => drawn.push(t.strokeStyle) : () => {},
    set: (t, k, v) => { t[k] = v; return true; },
  });
  /* Only ids that the page really has. */
  const ids = new Map([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => [m[1], new El(m[1])]));
  for (const m of html.matchAll(/<button[^>]*\bid="([^"]+)"/g)) ids.get(m[1]).isButton = true;
  const lamps = [...html.matchAll(/data-lamp="(\d)"/g)].map((m) => { const e = new El(); e.dataset.lamp = m[1]; return e; });
  const body = new El("body");
  const document = {
    hidden: false, activeElement: body, listeners: {},
    getElementById: (id) => ids.get(id) ?? null,
    querySelectorAll: () => lamps,
    addEventListener(t, fn) { this.listeners[t] = fn; },
  };
  let now = 0, frames = new Map(), seq = 0;
  const window = {
    listeners: {}, devicePixelRatio: 1,
    addEventListener(t, fn) { this.listeners[t] = fn; },
    matchMedia: () => ({ matches: reduced, addEventListener() {} }),
  };
  const box = {
    window, document, console,
    performance: { now: () => now },
    requestAnimationFrame: (fn) => { frames.set(++seq, fn); return seq; },
    cancelAnimationFrame: (id) => { frames.delete(id); },
    Path2D: class { constructor(d) { assert.ok(!/NaN|undefined|Infinity/.test(d), "bad path: " + d); } },
    ResizeObserver: class { constructor(fn) { this.fn = fn; } observe() { this.fn(); } },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "app.js"), "utf8"), box, { filename: "app.js" });
  const C = window.SAFFRON;
  return {
    C, ids, document, drawn, lamps,
    status: () => ids.get("status").textContent,
    /* Runs animation frames at 60 Hz for some seconds. */
    wait(seconds) {
      const until = now + seconds * 1000;
      while (now < until - 1e-9) {
        now = Math.min(until, now + 1000 / 60);
        const due = [...frames.values()]; frames = new Map();
        due.forEach((fn) => fn(now));
      }
    },
    press(key, target = body, extra = {}) {
      let stopped = false;
      window.listeners.keydown({ key, target, preventDefault() { stopped = true; }, ...extra });
      return stopped;
    },
    click(id) { const el = ids.get(id); ids.get("deck").dispatch("click", { target: { closest: () => ({ dataset: { do: el.id } }) } }); },
    tap(button = 0) { ids.get("glass").dispatch("pointerdown", { button }); },
    pending: () => frames.size,
  };
}
const near = (a, b, tolerance, what) => assert.ok(Math.abs(a - b) <= tolerance, `${what}: ${a} is not ${b} +- ${tolerance}`);

/* ---- the picture against the frames (A-) ---- */
{
  const { C } = load();
  /* counter: 500 every five film frames, never up, ends at zero */
  assert.strictEqual(C.count(0), 0);
  for (let n = 1; n < 500; n++) assert.ok(C.count(n) > C.count(n - 1), "the counter only falls");
  near((C.count(200) - C.count(100)) / 100 * FPS, 2400, 10, "counts per second");
  /* bars: half distance measured on clip OR at four ranges */
  for (const [range, half] of [[36600, 272.5], [33000, 246], [24400, 184.5], [21100, 160]]) {
    near(C.barAt(C.framesTo(range)), half, 5, `bars at ${range}`);
  }
  /* end wall: half width on clip D77, brought to the scale of clip OR */
  for (const [n, half] of [[2, 326], [4, 254.5], [6, 202], [8, 160], [11, 110], [16, 57.5]]) {
    near(C.wallAt(n), half * 720 / 708, 7, `wall at ${n} frames`);
  }
  /* ribs: the pairs seen on clip OR */
  const seen = [[327, 181], [285, 160], [254, 141], [227], [203]];
  for (let n = 300; n < 305; n++) {
    const wide = Array.from(C.ribsAt(n)).filter((w) => w > 135);
    assert.ok(seen.some((s) => s.every((x) => wide.some((w) => Math.abs(w - x) < 8))), `ribs at ${n}: ${wide}`);
  }
  for (let n = 1; n < 40; n++) assert.ok(C.ribsAt(n).every((w) => w > C.wallAt(n)), "no rib behind the wall");
}

/* ---- a run by keyboard, fired on the mark ---- */
{
  const t = load();
  assert.strictEqual(t.C.G.phase, "idle");
  assert.strictEqual(t.pending(), 0, "nothing moves before the run");
  t.press(" ");
  assert.strictEqual(t.C.G.shotAt, null, "no shot before the run");
  t.press("3");
  t.press("Enter");
  t.wait(1);
  const a = t.C.state(), wide = t.C.scene(a).bars;
  t.wait(1);
  const b = t.C.state();
  near(a.value - b.value, 2400, 150, "fall in one second");
  assert.ok(t.C.scene(b).bars < wide, "the bars close");
  assert.strictEqual(t.C.scene(b).mark, false);
  t.wait(2.3);
  assert.strictEqual(t.C.G.phase, "lock");
  assert.strictEqual(t.C.state().value, 0);
  const z = t.C.scene(t.C.state());
  assert.ok(z.cross !== z.mark && z.bars === null && z.ribs.length === 0, "cross or mark, alone");
  assert.ok(t.press(" "), "Space does not scroll the page");
  assert.strictEqual(t.C.G.result, "hit");
  assert.strictEqual(t.C.scene(t.C.state()).bolts.length, 2, "two traces go out");
  const at = t.C.G.shotAt;
  t.press(" ");
  assert.strictEqual(t.C.G.shotAt, at, "one shot for each run");
  t.wait(3);
  assert.strictEqual(t.C.G.phase, "over");
  assert.ok(t.C.scene(t.C.state()).bloom.length === 3 && t.C.scene(t.C.state()).mark);
  assert.match(t.status(), /On the mark.*after zero/);
  assert.strictEqual(t.pending(), 0, "the loop stops at the end");
  t.press("Enter");
  assert.ok(t.C.G.phase === "run" && t.C.G.shotAt === null, "Enter runs again");
}

/* ---- pointer: early shot, and the run goes on to zero ---- */
{
  const t = load();
  t.click("near");
  t.tap();
  assert.strictEqual(t.C.G.phase, "run");
  t.wait(1);
  t.tap(2);
  assert.strictEqual(t.C.G.shotAt, null, "only the main button fires");
  t.tap();
  assert.strictEqual(t.C.G.result, "short");
  assert.match(t.status(), /^Short\..*range 00\d{4}/);
  t.wait(1);
  assert.strictEqual(t.C.G.phase, "run");
  t.wait(6);
  assert.ok(t.C.G.phase === "over" && t.C.G.result === "short");
  const s = t.C.scene(t.C.state());
  assert.ok(!s.mark && !s.cross && !s.bloom.length, "no mark after a miss");
}

/* ---- limits of the shot ---- */
for (const [n, result] of [[6, "hit"], [6.01, "short"], [0, "hit"], [-33.9, "hit"]]) {
  const { C, press } = load();
  press("3"); press("Enter");
  C.advance(C.G.startN - n);
  C.fire();
  assert.strictEqual(C.G.result, result, `shot at ${n} frames`);
  C.advance(40 + n); C.advance(40);
  assert.strictEqual(C.G.phase, "over");
}

/* ---- no shot ---- */
{
  const t = load();
  t.press("3"); t.press("Enter");
  t.wait(8);
  assert.strictEqual(t.C.G.result, "late");
  assert.match(t.status(), /Overrun/);
  t.press(" ");
  assert.strictEqual(t.C.G.shotAt, null);
}

/* ---- hold, hidden page, display off ---- */
{
  const t = load();
  t.press("2"); t.press("Enter");
  t.wait(1); t.press("p");
  const v = t.C.state().value;
  t.wait(5); t.press(" ");
  assert.ok(t.C.state().value === v && t.C.G.shotAt === null, "held: no time, no shot");
  t.press("p"); t.wait(.5);
  near(v - t.C.state().value, 1200, 150, "the held time is not counted");
  t.document.hidden = true; t.document.listeners.visibilitychange();
  assert.strictEqual(t.C.G.held, true, "a hidden page holds the run");
  t.press("p"); t.press("d");
  assert.strictEqual(t.C.G.dark, true);
  t.drawn.length = 0;
  t.wait(.5);
  assert.strictEqual(t.drawn.length, 0, "display off: no line on the glass");
  t.C.advance(t.C.state().n);
  t.press(" ");
  assert.ok(t.C.G.result === "hit" && /display off/.test(t.status()));
}

/* ---- focus: buttons keep their keys, Fire answers at once ---- */
{
  const t = load(), run = t.ids.get("run"), fire = t.ids.get("fire");
  assert.strictEqual(t.press("Enter", run), false);
  assert.strictEqual(t.C.G.phase, "idle", "the click of the button starts it, not the key");
  t.document.activeElement = run;
  t.click("run");
  assert.strictEqual(t.document.activeElement, fire);
  t.press("Enter", { id: "body" }, { ctrlKey: true });
  t.press(" ", t.ids.get("hold"));
  assert.strictEqual(t.C.G.shotAt, null);
  t.press(" ", fire, { repeat: true });
  assert.strictEqual(t.C.G.shotAt, null, "a held key does not fire");
  t.press(" ", fire);
  assert.notStrictEqual(t.C.G.shotAt, null);
}

/* ---- reduced motion: still trench, slow steps, still mark, same timing ---- */
{
  const t = load({ reduced: true });
  t.press("3"); t.press("Enter");
  const values = new Set(), ribs = new Set();
  for (let i = 0; i < 30; i++) {
    t.wait(.1);
    values.add(t.C.state().value); ribs.add(Math.round(t.C.ribsAt(t.C.state().n).at(-1)));
  }
  assert.ok(values.size <= 9, `at most three changes a second: ${values.size}`);
  assert.strictEqual(ribs.size, 1, "the ribs do not move");
  t.wait(1.3);
  assert.strictEqual(t.C.G.phase, "lock");
  for (let i = 0; i < 10; i++) { assert.ok(t.C.scene(t.C.state()).mark, "the mark does not blink"); t.wait(.05); }
  t.press(" ");
  assert.strictEqual(t.C.scene(t.C.state()).bolts.length, 0);
  t.wait(3);
  assert.strictEqual(t.C.G.result, "hit");
}

/* ---- blinking under three flashes a second ---- */
{
  const { C } = load();
  let changes = 0, before = null;
  for (let f = 0; f < 48; f++) {
    const mark = C.scene({ n: -f, value: 0, sinceShot: -1 }).mark;
    if (before !== null && mark !== before) changes++;
    before = mark;
  }
  assert.ok(changes / 2 / (48 / FPS) < 3, "flashes per second");
}

/* ---- homage: no name of the film in the interface ---- */
assert.doesNotMatch(html.replace(/<title>.*<\/title>/, ""), /star wars|x-wing|rebel|death star|yavin|skywalker|lucas|jedi|the force/i);

console.log("star-wars-targeting-computer/test.js: all assertions passed");
