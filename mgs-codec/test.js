"use strict";
/* DOM-stub test for mgs-codec/app.js. It sends the page's own key, pointer and
   button events and moves the clock by hand: answer a call, advance the text,
   tune, transmit, NO RESPONSE, the memory grid, the hidden station, the walk,
   the ring, and the same visit with reduced motion.
   Run: node mgs-codec/test.js
   No jsdom on purpose: the repo has no dependencies and no build step. */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const source = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");

/* ---- one page: a fresh copy of the app with its own stubs ---- */
function page({ reduce = false } = {}) {
  const rects = [], words = [], notes = [];
  class El {
    constructor() { this.listeners = {}; this.attrs = {}; this.style = {}; this.textContent = ""; }
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
    dispatch(type, e = {}) { (this.listeners[type] || []).forEach((fn) => fn({ preventDefault() {}, button: 0, detail: 1, ...e })); }
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k]; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 640, height: 448 }; }
    getContext() {
      return this.ctx ??= new Proxy({ fillStyle: "", globalAlpha: 1 }, {
        get: (o, k) => (k in o ? o[k] : k === "measureText" ? (t) => ({ width: t.length * 6 })
          : k === "fillRect" ? (x, y, w, h) => rects.push([x, y, w, h, o.fillStyle])
          : k === "fillText" ? (t, x, y) => words.push([t, x, y])
          : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
          : k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}),
        set: (o, k, v) => { o[k] = v; return true; },
      });
    }
  }
  const ids = new Map(), byId = (id) => { if (!ids.has(id)) ids.set(id, new El()); return ids.get(id); };
  const win = new El();
  const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  Object.assign(win, {
    matchMedia: () => ({ matches: reduce, addEventListener() {} }), requestAnimationFrame() {},
    GALENA_PORTRAITS: { W: 52, H: 89, tones: () => new Float32Array(52 * 89) },
    AudioContext: class {
      constructor() { this.currentTime = 0; this.destination = {}; }
      resume() {}
      createGain() { return { gain: param, connect: (n) => n }; }
      createOscillator() { return { frequency: {}, connect: (n) => n, start: (at) => notes.push(at), stop() {} }; }
    },
  });
  const sandbox = { window: win, document: { getElementById: byId, createElement: () => new El() }, setTimeout: (fn) => fn(), console };
  vm.runInNewContext(source, sandbox, { filename: "app.js" });
  const G = win.GALENA, S = G.S;
  const down = (key, extra) => win.dispatch("keydown", { key, ...extra }), up = (key) => win.dispatch("keyup", { key });
  return {
    G, S, byId, notes, down, up,
    key: (k) => { down(k); up(k); },
    tap: (x, y) => { byId("screen").dispatch("pointerdown", { clientX: x * 2, clientY: y * 2 }); win.dispatch("pointerup"); },
    wait: (ms) => { for (; ms > 0; ms -= 20) G.advance(Math.min(20, ms)); },
    paint: () => { rects.length = words.length = 0; G.draw(); return { rects, text: words.sort((a, b) => a[2] - b[2] || a[1] - b[1]).map((w) => w[0]).join("") }; },
    /* Select in the scene, and the radio lights up */
    open() { this.key("s"); this.wait(400); assert.strictEqual(S.phase, "idle"); },
    /* presses Enter until the talk is over; returns the turns that were read */
    finish() {
      const seen = [], end = S.via === "in" ? "field" : "idle";
      for (let i = 0; i < 40 && S.phase !== end; i++) {
        if (S.phase === "call" && !S.fading) { seen.push(S.script[S.turn][1]); this.key("Enter"); }
        this.wait(200);
      }
      assert.strictEqual(S.phase, end, "a received call closes the radio, a made one goes back to the dial");
      return seen;
    },
  };
}
const litBars = ({ rects }) => new Set(rects.filter((r) => r[4] === "#c8f4f4").map((r) => Math.floor((r[1] - 52) / 5))).size;
const has = ({ rects }, ...r) => rects.some((q) => r.every((v, i) => q[i] === v));

/* ---- incoming call: alert, answer, opening in layers, text, end ---- */
{
  const p = page(), { S, G } = p;
  assert.strictEqual(S.phase, "field");
  p.key("Enter");
  assert.strictEqual(S.phase, "field", "nothing to answer yet");
  p.wait(1700);
  assert.strictEqual(S.alert, "odile", "the first call comes in by itself");
  S.alertT = 0; assert.ok(has(p.paint(), 127, 49, 60, 12, "#f00000"), "red plate, measured place");
  const blink = [0, 260, 300, 430, 450, 700, 720, 1300, 1345].map((t) => { S.alertT = t; return has(p.paint(), 127, 49, 60, 12) ? 1 : 0; });
  assert.deepStrictEqual(blink, [1, 1, 0, 0, 1, 1, 0, 0, 1], "it blinks in pairs");
  assert.match(p.byId("status").textContent, /Incoming call/);
  p.key("s");
  assert.strictEqual(S.phase, "open");
  assert.strictEqual(S.freq, G.CONTACTS.odile.freq, "the dial goes to the caller");
  S.t = 50; assert.ok(!has(p.paint(), 119, 50, 80, 48), "black first");
  S.t = 260; assert.ok(p.paint().rects.some((r) => r[4] === "#a8f0e0") && !has(p.paint(), 119, 50, 80, 48), "then the figures alone");
  S.t = 900; assert.ok(has(p.paint(), 119, 50, 80, 48) && litBars(p.paint()) === 0, "then the panel, unlit");
  S.t = 1900; assert.ok(litBars(p.paint()) > 2, "then the bars");
  p.wait(300);
  assert.strictEqual(S.phase, "call");
  const words = p.paint().text;
  assert.ok(words.startsWith("Dam crest, this is valley control."), "the text comes as a whole block");
  assert.match(p.byId("spoken").textContent, /^ODILE: Dam crest/);

  /* bars move while someone speaks, and rest afterwards */
  const levels = new Set();
  for (let i = 0; i < 40; i++) { p.wait(40); levels.add(litBars(p.paint())); }
  assert.ok(levels.size > 1 && Math.max(...levels) <= 9, "the bars follow the voice");
  p.wait(9000);
  assert.strictEqual(litBars(p.paint()), 8, "and rest at eight");
  assert.ok(has(p.paint(), 283, 206, 8, 1, "#969696"), "the marker shows that the text can move on");
  assert.strictEqual(S.turn, 0, "the text never moves on alone");

  /* a second press during the fade does not skip a turn */
  p.key("Enter"); p.key("Enter");
  assert.strictEqual(p.paint().text, "", "one empty frame between two texts");
  p.wait(60);
  assert.strictEqual(S.turn, 1);
  assert.ok(p.paint().text.startsWith("Still here."), "and the next text whole");
  assert.match(p.byId("spoken").textContent, /^You: /);
  p.key("s"); p.key("Escape");
  assert.strictEqual(S.phase, "call", "as in the manual, no exit while transmitting");
  assert.strictEqual(p.finish().length, G.CONTACTS.odile.calls[0].length - 1, "every turn is shown once");
  assert.ok(!has(p.paint(), 119, 50, 80, 48), "the radio is gone");
}

/* ---- tuning: one step, hold, both ends of the dial ---- */
{
  const p = page(), { S } = p;
  p.key("s"); assert.strictEqual(S.phase, "enter", "Select opens the radio without a call");
  p.wait(400); assert.strictEqual(S.phase, "idle");
  p.key("ArrowRight"); assert.strictEqual(S.freq, 14301);
  p.key("ArrowLeft"); p.key("ArrowLeft"); assert.strictEqual(S.freq, 14499, "the dial goes round");
  p.key("ArrowRight"); assert.strictEqual(S.freq, 14300);
  p.down("ArrowRight"); p.down("ArrowRight", { repeat: true });
  assert.strictEqual(S.freq, 14301, "the key repeat of the system is ignored");
  assert.ok(p.paint().rects.some((r) => r[4] === "#f4fffa" && r[0] === 213), "the pressed arrow is lit");
  p.wait(1000);
  const held = S.freq; assert.ok(held > 14316 && held < 14324, `held for a second, about 30 steps a second: ${held}`);
  p.up("ArrowRight"); p.wait(1000); assert.strictEqual(S.freq, held, "it stops on release");
  assert.ok(!p.paint().rects.some((r) => r[4] === "#f4fffa"));
  const line = () => p.paint().rects.some((r) => r[4] === "#566a62");
  S.t = 1700; assert.ok(line(), "the line under the dial"); S.t = 1800; assert.ok(!line(), "goes out for a moment"); S.t = 2140; assert.ok(line());
  p.key("s"); assert.strictEqual(S.phase, "leave"); p.wait(1100); assert.strictEqual(S.phase, "field", "Select leaves the radio");
  p.open(); p.key("Escape"); p.wait(1100); assert.strictEqual(S.phase, "field", "so does Escape");
}

/* ---- transmitting: nobody, and somebody ---- */
{
  const p = page(), { S } = p;
  p.open(); p.key("ArrowRight"); p.key("ArrowUp");
  assert.strictEqual(S.phase, "connect");
  assert.ok(p.paint().rects.some((r) => r[4] === "#c8f8f0" && r[1] < 40), "PTT is lit");
  p.key("ArrowRight"); assert.strictEqual(S.freq, 14301, "no tuning while calling");
  p.wait(2400);
  assert.strictEqual(S.phase, "none"); assert.strictEqual(p.paint().text, "NO RESPONSE");
  p.wait(2000); assert.strictEqual(S.phase, "idle", "back to the dial by itself");
  while (S.freq !== 14327) p.key("ArrowRight");
  p.key("Enter"); p.wait(3200);
  assert.strictEqual(S.phase, "call"); assert.strictEqual(S.contact, "odile"); assert.strictEqual(S.via, "ptt");
}

/* ---- memory: 2 x 4 grid, limits, cancel, call; then the hidden station ---- */
{
  const p = page(), { S, G } = p;
  p.open(); p.key("ArrowDown");
  assert.strictEqual(S.phase, "memory");
  const low = () => Math.max(...p.paint().rects.filter((r) => r[4] === "#101818").map((r) => r[1]));
  const folded = low(); p.wait(150); assert.ok(folded < 140 && low() === 194, "the rows slide out");
  assert.ok(p.paint().text.startsWith("ODILEIMMABRUNOTEOSAREPAU"), "six names, by rows");
  assert.ok(!S.memory.includes("magpie"), "the hidden station is not listed");
  p.key("ArrowLeft"); p.key("ArrowUp"); assert.strictEqual(S.sel, 0, "stays inside the grid");
  p.key("ArrowRight"); p.key("ArrowDown"); p.key("ArrowDown"); assert.strictEqual(S.sel, 5);
  p.key("ArrowDown"); p.key("ArrowRight"); assert.strictEqual(S.sel, 5, "empty cells cannot be chosen");
  assert.strictEqual(S.freq, 14300, "the dial waits for the choice");
  p.key("Escape"); assert.strictEqual(S.phase, "idle"); assert.strictEqual(S.freq, 14300, "cancel leaves the dial alone");
  p.key("ArrowDown"); assert.strictEqual(S.sel, 0);
  p.key("ArrowRight"); p.key("ArrowDown"); p.key("ArrowDown"); p.key("Enter");
  assert.strictEqual(S.freq, G.CONTACTS.pau.freq, "the dial jumps to the chosen contact");
  p.wait(3200); assert.strictEqual(S.contact, "pau");
  assert.ok(p.paint().rects.some((r) => r[4] === "#c8f8f0" && r[1] > 105), "MEMORY is lit");
  assert.ok(p.finish().join(" ").includes("painted on the door"), "the clue to the hidden station");

  while (S.freq !== 14493) p.key("ArrowRight");
  p.key("ArrowUp"); p.wait(3200);
  assert.strictEqual(S.contact, "magpie"); p.finish();
  assert.strictEqual(S.memory.indexOf("magpie"), 6, "a new contact joins the memory");
  p.key("ArrowUp"); p.wait(3200);
  assert.strictEqual(S.script, G.CONTACTS.magpie.calls[1], "the second call is another talk"); p.finish();
  assert.strictEqual(S.memory.length, 7, "and is not listed twice");
  p.key("ArrowDown"); for (let i = 0; i < 4; i++) p.key("ArrowDown");
  assert.strictEqual(S.sel, 6); p.key("ArrowRight"); assert.strictEqual(S.sel, 6);
}

/* ---- the same by pointer on the picture, and by the buttons ---- */
{
  const p = page(), { S } = p;
  p.tap(156, 55); assert.strictEqual(S.phase, "field", "no plate, nothing to press");
  p.wait(1700); p.tap(156, 55); assert.strictEqual(S.phase, "open");
  p.wait(100); p.tap(160, 160); assert.strictEqual(S.phase, "call", "a tap skips the opening");
  p.tap(160, 160); p.wait(200); assert.strictEqual(S.turn, 1); p.finish();
  p.open(); p.tap(216, 73); assert.strictEqual(S.freq, 14328); p.tap(101, 73); assert.strictEqual(S.freq, 14327);
  p.tap(159, 114); assert.strictEqual(S.phase, "memory");
  p.tap(159, 114); assert.strictEqual(S.phase, "idle", "the label closes it as well");
  p.tap(159, 114); p.tap(210, 200); assert.strictEqual(S.phase, "memory", "an empty cell does nothing");
  p.tap(210, 160); assert.strictEqual(S.phase, "connect"); assert.strictEqual(S.freq, 14438);
  p.wait(3200); p.finish(); p.tap(159, 132); p.wait(1100); assert.strictEqual(S.phase, "field");
  p.byId("select").dispatch("click"); p.wait(400); assert.strictEqual(S.phase, "idle");
  p.byId("right").dispatch("click", { detail: 0 }); assert.strictEqual(S.freq, 14439, "arrow button by keyboard");
  p.wait(1000); assert.strictEqual(S.freq, 14439, "and it does not stick");
  p.down("Enter", { target: { closest: () => ({}) } }); assert.strictEqual(S.phase, "idle", "Enter on a button is the button's");
  p.byId("ok").dispatch("click"); assert.strictEqual(S.phase, "connect");
  assert.strictEqual(p.byId("left").getAttribute("aria-disabled"), "true");
}

/* ---- the walk, and the order of the calls ---- */
{
  const p = page(), { S, G } = p, x = S.walk.x;
  p.down("ArrowLeft"); p.wait(500); p.up("ArrowLeft"); assert.ok(S.walk.x < x);
  p.down("ArrowLeft"); p.wait(20000); assert.strictEqual(S.walk.x, 98, "stops at the edge"); p.up("ArrowLeft");
  for (const who of [...G.INCOMING, G.INCOMING[0]]) {
    if (!S.alert) p.wait(7100);
    assert.strictEqual(S.alert, who); p.key("s"); p.wait(2300); p.finish();
  }
}

/* ---- ring: silent until asked for ---- */
{
  const p = page();
  p.wait(6000); assert.strictEqual(p.notes.length, 0, "silent by default");
  p.byId("sound").dispatch("click"); assert.strictEqual(p.notes.length, 3, "rings at once if a call waits");
  p.wait(2700); assert.strictEqual(p.notes.length, 6);
  p.byId("sound").dispatch("click"); p.wait(6000); assert.strictEqual(p.notes.length, 6, "and can be silenced");
}

/* ---- prefers-reduced-motion ---- */
{
  const p = page({ reduce: true }), { S } = p;
  p.wait(1700);
  for (const t of [0, 400, 450]) { S.alertT = t; assert.ok(has(p.paint(), 127, 49, 60, 12), "steady plate"); }
  p.key("s"); p.wait(20); assert.strictEqual(S.phase, "call", "no opening");
  const levels = new Set(); for (let i = 0; i < 20; i++) { p.wait(40); levels.add(litBars(p.paint())); }
  assert.strictEqual(levels.size, 1, "steady bars");
  p.key("Enter"); assert.strictEqual(S.turn, 1, "no fade"); assert.strictEqual(S.fading, false); p.finish();
}

/* ---- texts: they fit, and they are the tribute's own ---- */
{
  const { G } = page(), people = Object.values(G.CONTACTS);
  assert.strictEqual(new Set(people.map((c) => c.freq)).size, people.length, "one frequency each");
  assert.ok(people.every((c) => c.freq >= 14300 && c.freq <= 14499), "all of them can be tuned");
  assert.ok(people.length <= 8, "they fit in 2 x 4");
  for (const c of people) for (const call of c.calls) for (const [who, text] of call) {
    const lines = text.split("\n");
    assert.ok("<>".includes(who) && lines.length <= 4 && lines.every((l) => l.length <= 38), text);
  }
  const shown = fs.readFileSync(path.join(__dirname, "index.html"), "utf8").replace("../docs/mgs-codec.html", "") + source; // the address of its sheet is no text
  assert.doesNotMatch(shown, /konami|metal gear|codec|snake|campbell|otacon|meryl|mei ling|140\.85|140\.15/i);
}

console.log("mgs-codec/test.js: all assertions passed");
