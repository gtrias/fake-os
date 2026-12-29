"use strict";
/* DOM-stub test for br2049-lapd/app.js, same approach as wopr/test.js: no
   jsdom, the page has no build step. Covers the search for the two equal
   records by keyboard and by pointer, the panel of the craft,
   prefers-reduced-motion, narrow screens, sound off by default, and that no
   protected name reaches the page.
   Run: node br2049-lapd/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const nodes = [];
class El {
  constructor(tag) {
    Object.assign(this, { tagName: tag, children: [], parentNode: null, attrs: {}, listeners: {}, hidden: false, disabled: false, _text: "" });
    this.style = { setProperty: (k, v) => { this.style[k] = v; } };
    nodes.push(this);
  }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._text = String(v); this.children = []; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  remove() { this.parentNode.children = this.parentNode.children.filter((x) => x !== this); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  closest() { return this.tagName === "button" ? this : null; }
  focus() { El.focused = this; }
  fire(type, more = {}) {
    if (this.disabled && type === "click") return;
    const event = { target: this, preventDefault() {}, stopPropagation() {}, ...more };
    (this.listeners[type] || []).forEach((fn) => fn(event));
  }
  all(test, out = []) {
    if (test(this)) out.push(this);
    this.children.forEach((c) => c.all(test, out));
    return out;
  }
  labelled(re) { return this.all((n) => re.test(n.attrs["aria-label"] || "")); }
}

/* One page per call, with its own clock at 50 frames per second. */
function open({ reduced = false, narrow = false } = {}) {
  const ids = new Map();
  const $ = (id) => {
    if (!ids.has(id)) ids.set(id, new El(/^(view|keys)-|Screen$|Say$/.test(id) ? "div" : "button"));
    return ids.get(id);
  };
  let now = 0, waiting = null, audio = 0;
  const window = {
    listeners: {},
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    matchMedia: (q) => ({ matches: /motion/.test(q) ? reduced : narrow, addEventListener() {} }),
    requestAnimationFrame(fn) { assert.strictEqual(waiting, null, "only one frame is pending"); waiting = fn; },
    AudioContext: class { constructor() { audio++; } resume() {} },
  };
  const context = vm.createContext({ window, console, document: { getElementById: $, createElementNS: (_, t) => new El(t) } });
  for (const file of ["shapes.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, file), "utf8"), context, { filename: file });
  return {
    app: window.BESSONA, $, context, window,
    films: vm.runInContext("FILMS", context),
    say: () => $("archiveSay").textContent,
    tell: () => $("dashSay").textContent,
    press(...keys) { for (const key of keys) window.listeners.keydown.forEach((fn) => fn({ key, target: new El("body"), preventDefault() {} })); },
    pass(ms) {
      for (const end = now + ms; now < end;) {
        now += 20;
        const fn = waiting;
        waiting = null;
        if (fn) fn(now);
      }
    },
    audio: () => audio,
  };
}

/* ---- the films: exactly one pair is the same strand ---- */
const p = open();
{
  const pairs = [];
  for (let i = 0; i < p.films.length; i++) for (let j = i + 1; j < p.films.length; j++) {
    if (vm.runInContext(`compareStrands(FILMS[${i}].strand, FILMS[${j}].strand).same`, p.context)) pairs.push([p.films[i].entry, p.films[j].entry]);
  }
  assert.strictEqual(pairs.length, 1, "one pair only");
  assert.deepStrictEqual(pairs[0].sort(), ["FOUND", "LOST"]);
  for (const f of p.films) {
    assert.strictEqual(f.strand.length, 48);
    assert.ok(f.strand.every((row) => row.length === 10 && row.every((g) => /^[ACGT]{3}$/.test(g))));
  }
}

/* ---- by keyboard: fault, films, a wrong pair, the right pair ---- */
{
  assert.strictEqual(p.app.archive.stage, "error");
  assert.ok(p.$("keys-strips").hidden);
  p.press("a", "v", "Escape");
  assert.strictEqual(p.app.archive.stage, "error", "other keys do nothing here");
  p.press("Enter");
  assert.strictEqual(p.app.archive.stage, "strips");
  assert.ok(p.app.archive.top < 0, "the films spin in");
  p.pass(3000);
  assert.strictEqual(p.app.archive.top, 0, "and stop with row 1 at the top");
  assert.ok(!p.app.moving(), "nothing runs once they stop");

  p.press("ArrowDown", "ArrowDown", "ArrowUp");
  p.pass(2000);
  assert.strictEqual(p.app.archive.top, 1);
  assert.match(p.say(), /Row 2 of 48/);
  p.press("ArrowUp", "ArrowUp");
  p.pass(2000);
  assert.match(p.say(), /Row 48 of 48/, "the films are loops");

  p.press(" ");
  p.pass(500);
  assert.ok(p.app.moving() && p.app.archive.running);
  p.press(" ");
  p.pass(3000);
  assert.ok(!p.app.moving());
  assert.ok(Number.isInteger(p.app.archive.top), "a stop leaves a whole row at the top");

  p.press("Enter");
  assert.strictEqual(p.app.archive.stage, "strips", "no comparison without two films");
  assert.match(p.say(), /first/);
  assert.ok(p.$("open").disabled);
  p.press("4", "a", "b");
  assert.match(p.say(), /cannot be compared with itself/);
  assert.strictEqual(p.app.archive.b, null);
  p.press("ArrowRight", "6", "b", "Enter");
  assert.strictEqual(p.app.archive.stage, "cards");
  assert.strictEqual(p.app.archive.tab, 1);

  p.press("v");
  assert.strictEqual(p.app.archive.tab, 3, "the check is made on the record");
  p.press("1");
  assert.strictEqual(p.app.archive.tab, 3, "tabs wait for the check");
  assert.strictEqual(p.app.archive.verdict, null);
  p.pass(2000);
  assert.ok(!p.app.archive.verdict.same);
  assert.match(p.say(), /Not the same: \d+ of 480 groups differ, the first in row 22/);

  p.press("Escape", "8", "b", "Enter", "v");
  p.pass(2000);
  assert.ok(p.app.archive.verdict.same);
  assert.match(p.say(), /Same strand.*5093 was entered LOST and 7316 was entered FOUND/);
  for (const [key, tab] of [["1", 0], ["2", 1], ["3", 2], ["4", 3]]) {
    p.press(key);
    assert.strictEqual(p.app.archive.tab, tab);
  }
  p.press("r");
  assert.strictEqual(p.app.archive.stage, "error");
  assert.strictEqual(p.app.archive.a, null);
}

/* ---- leaving in the middle of a check drops it ---- */
{
  const q = open();
  q.press("Enter", "4", "a", "8", "b", "Enter", "v");
  q.pass(300);
  q.press("Escape");
  q.pass(3000);
  assert.strictEqual(q.app.archive.stage, "strips");
  assert.strictEqual(q.app.archive.verdict, null);
}

/* ---- the same by pointer, on the drawing and with the buttons ---- */
{
  const q = open();
  const drawing = q.$("archiveScreen");
  drawing.labelled(/Read the films/)[0].fire("click");
  q.pass(3000);
  const strips = drawing.labelled(/^Strip \d: entry/);
  assert.strictEqual(strips.length, 3);
  strips[0].fire("click");
  assert.strictEqual(q.app.archive.sel, 0);
  for (let i = 0; i < 3; i++) q.$("filmNext").fire("click");
  q.$("putA").fire("click");
  strips[2].fire("click");
  for (let i = 0; i < 4; i++) q.$("filmBack").fire("click");
  assert.strictEqual(q.app.archive.films[2], 7, "the films go round");
  q.$("putB").fire("click");
  assert.match(strips[2].attrs["aria-label"], /entry 7316, 14\.02\.2038, on side B/);

  /* dragging and the wheel wind the films */
  const svg = drawing.children[0];
  svg.fire("pointerdown", { clientY: 300 });
  q.window.listeners.pointermove.forEach((fn) => fn({ clientY: 270 }));
  q.window.listeners.pointerup.forEach((fn) => fn({}));
  q.window.listeners.pointermove.forEach((fn) => fn({ clientY: 0 }));
  svg.fire("wheel", { deltaY: 40 });
  q.pass(2000);
  assert.strictEqual(q.app.archive.top, 3);

  q.$("open").fire("click");
  drawing.labelled(/^Side B: tally/)[0].fire("click");
  assert.strictEqual(q.app.archive.tab, 2);
  assert.match(El.focused.attrs["aria-label"], /Side B: tally/, "a redrawn tab keeps the focus");
  drawing.labelled(/^Side A: record/)[0].fire("keydown", { key: "Enter" });
  assert.strictEqual(q.app.archive.tab, 3, "drawn controls answer to Enter");
  q.$("check").fire("click");
  q.pass(2000);
  assert.ok(q.app.archive.verdict.same);
}

/* ---- the panel of the craft ---- */
{
  const q = open();
  q.press("F2");
  assert.strictEqual(q.app.view, "dash");
  assert.ok(q.$("view-archive").hidden && !q.$("view-dash").hidden);
  assert.ok(q.app.moving(), "the ground moves");
  q.press("ArrowRight", "ArrowUp");
  assert.ok(!q.app.dash.auto, "touching the helm takes it");
  assert.match(q.tell(), /speed 65, 5 degrees to starboard/);
  for (let i = 0; i < 20; i++) q.press("ArrowUp", "ArrowLeft");
  assert.match(q.tell(), /speed 99, 30 degrees to port\. The engines run hot/);
  q.$("helm").fire("click");
  assert.ok(q.app.dash.auto && q.app.dash.speed === 60 && q.app.dash.turn === 0);

  q.press("c");
  assert.strictEqual(q.app.dash.mood, "call");
  assert.ok(q.$("helm").disabled);
  assert.match(q.$("call").textContent, /Answer/);
  const tinted = q.$("dashScreen").all((n) => /^display /.test(n.attrs.class || "")).map((n) => n.attrs.class);
  assert.deepStrictEqual(tinted, ["display call", "display call"]);
  q.press("c");
  assert.match(q.tell(), /^Order/);
  q.press("c");
  assert.strictEqual(q.app.dash.mood, "calm");

  q.$("dashScreen").labelled(/engine display/)[0].fire("click");
  assert.strictEqual(q.app.dash.look, 2);
  q.press("m");
  assert.strictEqual(q.app.dash.page, "maker");
  q.press("0", "F1");
  q.pass(100);
  assert.ok(!q.app.moving(), "the ground stops when the panel is not in view");
  q.$("tab-dash").fire("click");
  assert.strictEqual(q.app.view, "dash");
}

/* ---- prefers-reduced-motion: every result at once, nothing moves ---- */
{
  const q = open({ reduced: true });
  q.press("Enter");
  assert.strictEqual(q.app.archive.top, 0);
  q.press(" ");
  assert.strictEqual(q.app.archive.top, 12, "Run jumps instead of running");
  q.press("4", "a", "8", "b", "Enter", "v");
  assert.ok(q.app.archive.verdict.same);
  q.press("F2", "c", "c", "ArrowLeft");
  assert.ok(!q.app.moving());
}

/* ---- narrow screens open on one strip, one record, one display ---- */
{
  const q = open({ narrow: true });
  const width = (id) => Number(q.$(id).children[0].attrs.viewBox.split(" ")[2]);
  q.press("Enter");
  assert.ok(width("archiveScreen") < 260);
  q.press("4", "a", "8", "b", "Enter");
  const before = q.$("archiveScreen").children[0].attrs.viewBox;
  assert.ok(width("archiveScreen") < 360);
  q.press("x");
  assert.notStrictEqual(q.$("archiveScreen").children[0].attrs.viewBox, before);
  q.press("F2");
  assert.strictEqual(width("dashScreen"), 440);
}

/* ---- sound is off until asked for; every character has a glyph ---- */
{
  const q = open();
  q.press("Enter", "4", "a", "F2", "c");
  assert.strictEqual(q.audio(), 0);
  const drawn = vm.runInContext(`FILMS.map((f) => f.code + f.house + f.entry + f.date).join("")`, q.context);
  for (const c of drawn) assert.ok(vm.runInContext(`${JSON.stringify(c)} in GLYPHS`, q.context), "glyph " + c);
}

/* ---- nothing protected on the page (the title of the film is a credit) ---- */
{
  const page = ["index.html", "app.js", "shapes.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("Blade Runner 2049 (2017)", "").replace("../docs/br2049-lapd.html", ""); // nor is the address of its sheet
  for (const word of [/blade runner/i, /wallace/i, /ウォレス/, /tyrell/i, /\bjoi\b/i, /lapd\b(?!\.md)/i, /los angeles/i, /peugeot/i, /denabase"/i, /\b(4847|2181)\b/, /morrill/i, /kd6/i]) {
    assert.ok(!word.test(page), "protected: " + word);
  }
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(page), "no outside addresses");
  assert.ok(!/refs\//.test(page), "no frames on the page");
}

console.log("br2049-lapd/test.js: all assertions passed");
