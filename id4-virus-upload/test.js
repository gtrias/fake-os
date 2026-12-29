"use strict";
/* DOM-stub test for id4-virus-upload. Covers the main interaction (clean,
   measure three passes, start, run to zero and stay), its refusals, the feed
   table, the eight lines, keyboard and pointer, reduced motion, sound off by
   default, and the film's names staying out of the interface.
   Run: node id4-virus-upload/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html"), app = read("app.js"), css = read("style.css");

function load({ reduced = false } = {}) {
  const ids = new Map(), heard = [];
  let drawn = "";
  class El {
    constructor(id) { this.id = id; this.attrs = {}; this.on = {}; this.textContent = ""; this.width = 40; this.height = 379; }
    set innerHTML(v) {
      assert.ok(!/NaN|undefined|Infinity/.test(v), "bad drawing in " + this.id);
      drawn += v; for (const m of v.matchAll(/\bid="([^"]+)"/g)) ids.set(m[1], new El(m[1]));
      this.markup = v;
    }
    setAttribute(k, v) { assert.ok(!/NaN|undefined/.test(v), `bad ${k} in ${this.id}`); this.attrs[k] = String(v); }
    addEventListener(t, fn) { this.on[t] = fn; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 640, height: 480 }; }
    setPointerCapture() {}
    getContext() { return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: (i) => { this.pixels = i.data; } }; }
  }
  for (const m of html.matchAll(/\bid="([^"]+)"/g)) { assert.ok(!ids.has(m[1]), "repeated id " + m[1]); ids.set(m[1], new El(m[1])); }
  const document = { on: {}, getElementById: (id) => ids.get(id) ?? null, addEventListener(t, fn) { this.on[t] = fn; } };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class AudioContext {
    constructor() { heard.push("context"); this.currentTime = 0; }
    createOscillator() { return { frequency: param(), connect() {}, start() { heard.push("start"); }, stop() {} }; }
    createGain() { return { gain: param(), connect() {} }; }
    resume() {}
  }
  const window = { AudioContext, on: {}, addEventListener(t, fn) { this.on[t] = fn; }, matchMedia: () => ({ matches: reduced }) };
  let now = 0, seq = 0, frames = new Map();
  const page = { window, document, performance: { now: () => now },
    requestAnimationFrame: (fn) => { frames.set(++seq, fn); return seq; }, cancelAnimationFrame: (id) => { frames.delete(id); } };
  vm.compileFunction(app, Object.keys(page), { filename: "app.js" })(...Object.values(page));   /* in a vm context every use of Math is far slower */
  const SHAPE = { abcdef: 0, bc: 1, abdeg: 2, abcdg: 3, bcfg: 4, acdfg: 5, acdefg: 6, abc: 7, abcdefg: 8, abcdfg: 9, g: "-" };
  return {
    ids, heard, S: window.MINVA.S, M: window.MINVA, drawn: () => drawn, pending: () => frames.size,
    text: (id) => ids.get(id).textContent, attr: (id, k) => ids.get(id).attrs[k],
    key(k, times = 1, target = null, more = {}) { let stopped = false; for (let i = 0; i < times; i++) window.on.keydown({ key: k, target, preventDefault() { stopped = true; }, ...more }); return stopped; },
    click(name) { document.on.click({ target: { closest: () => ({ dataset: { do: name } }) } }); },
    slide(id, v) { ids.get(id).on.input({ target: { value: String(v) } }); },
    point(id, type, x, y) { ids.get(id).on[type]({ clientX: x / 2, clientY: y / 2, pointerId: 1 }); },
    wait(ms, step = 50) { const until = now + ms; while (now < until) { now += step; const due = [...frames.values()]; frames = new Map(); due.forEach((f) => f(now)); } },
    clock: () => Array.from({ length: 8 }, (_, i) => SHAPE[[..."abcdefg"].filter((s) => ids.get("d" + i + s).attrs.class === "seg on").join("")] ?? "?").join(""),
  };
}
const list = (v) => [...v];
const measure = (p, act) => { act("clean"); act("clean"); for (const n of [96, 84, 72]) { p.slide("length", n); act("mark"); } };

/* ---- the whole path by keyboard ---- */
{
  const p = load();
  assert.strictEqual(p.clock(), "--------", "no time before it is found");
  p.key("s"); assert.strictEqual(p.S.clock, "idle"); assert.match(p.text("status1"), /three marks. You have 0/);
  p.key("ArrowLeft", 12); p.key("m");
  assert.strictEqual(p.S.marks.length, 0, "no mark through the noise"); assert.match(p.text("status1"), /noise/);
  p.key("c", 2); p.key("ArrowRight", 2); p.key("m");
  assert.strictEqual(p.S.marks.length, 0, "no mark while the stripes lean"); assert.match(p.text("status1"), /too long/);
  p.key("ArrowLeft", 4); assert.match(p.text("status1"), /too short/);
  p.key("ArrowRight", 2); assert.strictEqual(p.M.upright(), 1); p.key("m");
  assert.deepStrictEqual(list(p.S.marks), [96]); assert.ok(p.M.upright() < .3, "the next pass leans");
  p.key("ArrowLeft", 12); p.key("m"); p.key("ArrowLeft", 12); p.key("m");
  assert.deepStrictEqual(list(p.S.marks), [96, 84, 72], "each pass is shorter");
  assert.match(p.ids.get("rows").markup, /12 shorter.*12 shorter/s);
  p.key("s"); assert.strictEqual(p.clock(), "00013000"); assert.strictEqual(p.S.clock, "run");
  p.wait(1500); assert.strictEqual(p.clock(), "00012850", "hundredths, in real time");
  p.key("s"); p.key("u"); assert.strictEqual(p.S.marks.length, 3); p.wait(500); assert.strictEqual(p.clock(), "00012800", "starting or undoing does not touch a running clock");
  p.key("l"); assert.strictEqual(p.clock(), "00001000"); p.wait(3000); p.key("l"); assert.strictEqual(p.clock(), "00000700", "the jump never adds time");
  p.wait(7000); assert.strictEqual(p.clock(), "00000000"); assert.strictEqual(p.S.clock, "zero"); assert.strictEqual(p.pending(), 0, "nothing runs at zero");
  p.wait(60000); p.key("s"); p.key("l"); assert.strictEqual(p.clock(), "00000000", "it stays there");
  p.key("x"); assert.strictEqual(p.clock(), "--------"); assert.strictEqual(p.S.marks.length, 0); assert.strictEqual(p.S.clean, 0);
}
/* ---- by pointer, start over in mid run, a tab that slept ---- */
{
  const p = load();
  measure(p, p.click); p.click("start"); assert.strictEqual(p.S.clock, "run");
  p.wait(80000, 80000); assert.strictEqual(p.clock(), "00001000", "the clock follows real time after a pause");
  p.wait(300000, 300000); assert.strictEqual(p.clock(), "00000000", "never below zero");
  p.click("reset"); measure(p, p.click); p.click("start"); p.click("reset"); p.wait(1000);
  assert.strictEqual(p.clock(), "--------"); assert.strictEqual(p.pending(), 0);
}
/* ---- palette ---- */
{
  const p = load();
  const before = Buffer.from(p.ids.get("fold").pixels); p.key("c", 9);
  assert.strictEqual(p.S.clean, 3); assert.ok(!before.equals(Buffer.from(p.ids.get("fold").pixels)), "cleaning changes the picture");
  p.slide("slide", 20); assert.strictEqual(p.S.length, 60); p.slide("slide", 500); assert.strictEqual(p.S.length, 120);
  p.key("u"); assert.match(p.text("status1"), /no mark/);
  p.slide("length", 97); p.key("m"); assert.deepStrictEqual(list(p.S.marks), [96], "one off is close enough");
  p.key("u"); assert.strictEqual(p.S.marks.length, 0);
  p.key("w"); assert.ok(p.attr("profile", "d").startsWith("M")); p.key("w"); assert.strictEqual(p.attr("profile", "d"), "");
  p.key("r"); assert.strictEqual(p.attr("rulers", "visibility"), "visible");
  p.key("k"); assert.strictEqual(p.attr("clock", "visibility"), "hidden");
  const n = p.S.length; p.key("ArrowLeft", 1, { tagName: "INPUT" }); assert.strictEqual(p.S.length, n, "the slider handles its own arrows");
  assert.ok(!p.key("r", 1, null, { ctrlKey: true }), "Ctrl+R still reloads");
}
/* ---- feed table ---- */
{
  const p = load();
  assert.ok(p.key("F2")); p.key("Enter"); assert.strictEqual(p.S.view, 2, "a plain cell does not open"); assert.match(p.text("status2"), /Nothing repeats/);
  p.key("ArrowDown", 9); p.key("ArrowRight"); assert.match(p.text("status2"), /something repeats/);
  assert.ok(!p.key("Enter", 1, { tagName: "BUTTON" }), "Enter on a button is the button's"); assert.strictEqual(p.S.view, 2);
  p.key("Enter"); assert.strictEqual(p.S.view, 1);
  p.key("F2"); p.key("ArrowUp", 40); p.key("ArrowLeft", 40); assert.deepStrictEqual([p.S.row, p.S.col], [0, 0]);
  p.point("table", "pointerdown", 950, 595); assert.strictEqual(p.S.view, 2, "the first press chooses"); p.point("table", "pointerdown", 950, 595); assert.strictEqual(p.S.view, 1, "the second one opens");
}
/* ---- eight lines ---- */
{
  const p = load();
  p.key("F3"); p.key("ArrowDown"); assert.strictEqual(p.S.dots[0], -10); p.key("ArrowUp", 40); assert.strictEqual(p.S.dots[0], -11);
  p.point("lines", "pointerdown", 138, 20); p.point("lines", "pointermove", 200, 295); p.point("lines", "pointerup", 0, 0); p.point("lines", "pointermove", 138, 700);
  assert.strictEqual(p.S.dots[0], 0, "dragged to the level, and left there");
  for (let i = 1; i < 8; i++) { p.key("ArrowRight"); p.key("Enter"); }
  assert.match(p.text("status3"), /All eight/); p.key("x"); assert.strictEqual(p.S.dots[7], 13);
}
/* ---- reduced motion, sound, names ---- */
{
  const p = load({ reduced: true });
  measure(p, p.click); p.click("start"); const seen = new Set(); for (let i = 0; i < 40; i++) { p.wait(50); seen.add(p.clock()); }
  assert.ok(seen.size <= 3 && list(seen).every((t) => t.endsWith("00")), "reduced motion: one change a second");
  p.click("last"); p.wait(10000); assert.strictEqual(p.clock(), "00000000");
  assert.deepStrictEqual(p.heard, [], "silent until asked");
  p.click("sound"); assert.strictEqual(p.heard[0], "context"); p.click("reset"); measure(p, p.click); p.click("start");
  const n = p.heard.length; p.wait(2000); assert.ok(p.heard.length > n, "it ticks"); p.click("sound"); const m = p.heard.length; p.wait(2000); assert.strictEqual(p.heard.length, m, "and stops");
  const seenText = html.replace(/<!--.*?-->/gs, "") + p.drawn();
  assert.ok(!/independence|id4|area 51|apple|powerbook|macintosh|mac os|compact cable|levinson|time remaining|jolly/i.test(seenText.replace(/id4-virus-upload/g, "")), "film and maker names stay out");
  assert.ok(!/https?:|@import|url\(/.test(css + html), "no outside requests");
}
console.log("id4-virus-upload: all tests passed");
