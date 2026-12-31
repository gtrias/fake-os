"use strict";
/* DOM-stub test for aperture-still-alive/app.js: the timeline of the four
   pages, the list anchored to the bottom, play / pause / restart, the orders
   typed at the terminal, the keyboard, sound off by default, reduced motion
   and narrow screens.
   Run: node aperture-still-alive/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const { PAGES, CREDITS, ART } = require("./content.js");
const source = ["content.js", "app.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n");

/* one page load; timers only move when the test says so */
function load({ calm = false, narrow = false } = {}) {
  const nodes = new Map();
  const made = { contexts: 0, tones: 0 };
  const node = () => {
    const classes = new Set();
    const n = {
      tagName: "DIV", textContent: "", value: "", hidden: false, attrs: {}, listeners: {}, style: { setProperty() {} },
      classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)), contains: (c) => classes.has(c) },
      setAttribute(k, v) { n.attrs[k] = v; },
      addEventListener(type, fn) { n.listeners[type] = fn; },
      focus() { document.activeElement = n; },
    };
    return n;
  };
  const document = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, { ...node(), id, parentNode: node() });
      return nodes.get(id);
    },
  };
  const media = {};
  const window = {
    listeners: {},
    addEventListener(type, fn) { window.listeners[type] = fn; },
    getSelection: () => "",
    matchMedia: (q) => (media[q] = { matches: /reduced/.test(q) ? calm : narrow, addEventListener(type, fn) { media[q].change = fn; } }),
  };
  let frames = [];
  let now = 0;
  class AudioContext {
    constructor() { made.contexts++; this.currentTime = 0; }
    resume() {}
    createOscillator() { return { frequency: {}, connect: (x) => x, start: () => made.tones++, stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x }; }
  }
  vm.runInNewContext(source, { window, document, AudioContext, performance: { now: () => now }, requestAnimationFrame: (fn) => frames.push(fn) });
  const $ = document.getElementById;
  const run = (seconds) => {
    for (let i = 0; i < Math.round(seconds * 25); i++) {
      now += 40;
      const due = frames;
      frames = [];
      due.forEach((fn) => fn(now));
    }
  };
  const key = (k, target = { tagName: "BODY" }) => {
    const e = { key: k, target, prevented: false, preventDefault() { e.prevented = true; } };
    window.listeners.keydown(e);
    return e;
  };
  const click = (id) => $(id).listeners.click({});
  const type = (text) => { $("order").value = text; $("order").listeners.input({}); };
  const order = (text) => { type(text); $("orderForm").listeners.submit({ preventDefault() {} }); };
  const list = () => $("credits").textContent.split("\n");
  return { L: window.GLOWWORM, $, run, key, click, type, order, list, made, media, tail: (n) => list().slice(-n) };
}

/* ---- content: fits the grid and the clock ---- */
const typedRows = PAGES.flatMap((p) => p.rows.filter(Boolean));
typedRows.forEach(([at, text], i) => {
  assert.ok(text.length <= 46, "fits the left panel: " + text);
  if (typedRows[i + 1]) assert.ok(at + text.length / 9.5 <= typedRows[i + 1][0], "typed before the next line starts: " + text);
});
CREDITS.forEach((c) => assert.ok(c.length <= 46, "fits the right panel: " + c));
for (const [name, drawing] of Object.entries(ART)) {
  const rows = drawing.split("\n");
  assert.ok(rows.length === 20 && rows.every((r) => r.length <= 40), name + " is 40 x 20");
}
for (const [, , name] of typedRows) assert.ok(!name || ART[name], "drawing exists: " + name);
const everything = [...typedRows.map((r) => r[1]), ...CREDITS].join("\n");
const visible = fs.readFileSync(path.join(__dirname, "index.html"), "utf8").replace(/<!--[^]*?-->|<[^>]+>/g, " ");
assert.doesNotMatch(everything + visible, /aperture|glados|portal|black mesa|still alive|enrichment|valve/i, "nothing of the game in the interface");

/* ---- the sequence by itself ---- */
{
  const p = load();
  const { L, $ } = p;
  assert.ok(L.S.playing, "starts by itself");
  p.run(0.6);
  assert.ok(!$("screen").classList.contains("on"), "black first");
  p.run(0.3);
  assert.ok($("screen").classList.contains("on"), "the frames appear at once");
  assert.ok($("letterCursor").hidden, "no cursor before the text");
  p.run(1.1); /* second 2 */
  assert.match($("letter").textContent, /^Station L/);
  assert.ok($("letter").textContent.length < 12, "typed letter by letter");
  assert.ok($("creditsCursor").hidden, "the list has not started");
  p.run(15); /* second 17 */
  assert.ok(p.list().includes(">SHOW KEEPERS"), "the list opens with its order");
  assert.strictEqual(p.list().length, 15, "anchored to the bottom row");
  assert.strictEqual($("drawing").textContent, "", "no drawing yet");
  p.run(8); /* 25 */
  assert.strictEqual($("drawing").textContent, ART.lighthouse, "first drawing at 24 s, whole");
  p.run(29.8); /* 54.8 */
  assert.strictEqual($("letter").textContent.split("\n").length, 21, "page 1 is full");
  p.run(0.6);
  assert.match($("letter").textContent, /^Sta?t?i?$/, "page 2 wipes page 1 at once");
}

/* ---- pages, drawings and closing at their seconds ---- */
{
  const { L, $ } = load();
  const nameAt = (t) => L.cueAt(t).name;
  assert.strictEqual(L.cueAt(23.9), undefined);
  assert.deepStrictEqual([24, 36.2, 46.1, 70.7, 138.4, 170].map(nameAt), ["lighthouse", "moth", "kettle", "umbrella", "cat", "lighthouse"]);
  assert.strictEqual(L.creditsAt(9.9, [], false).lines.length, 0);
  assert.strictEqual(L.creditsAt(10.1 + 0.76 * 9, [], false).shown, 10, "one line every 0.76 s");
  L.pause();
  L.seek(L.END);
  assert.strictEqual($("letter").textContent, "", "left panel empty at the end");
  assert.ok(!$("letterCursor").hidden, "with its cursor");
  assert.match($("credits").textContent, /THE LAMP IS YOURS NOW\.\nPLEASE MIND\nTHE TOP STEP!!/);
  assert.match($("playLabel").textContent, /Play again/);
  L.play();
  assert.ok(L.S.t < 1 && L.S.playing, "play at the end starts over");
  L.S.t = L.END - 0.1;
  L.advance(5);
  assert.ok(L.S.t === L.END && !L.S.playing, "stops at the end");
}

/* ---- play, pause, restart and pages: buttons, screen and keys ---- */
{
  const p = load();
  const { L, $ } = p;
  p.run(5);
  p.click("play");
  const at = L.S.t;
  p.run(3);
  assert.ok(!L.S.playing && L.S.t === at, "paused: nothing moves");
  assert.strictEqual($("playLabel").textContent, "Play");
  p.click("screen");
  p.run(1);
  assert.ok(L.S.t > at, "a click on the screen goes on from the same second");
  assert.ok(p.key(" ").prevented && !L.S.playing, "Space pauses");
  p.key(" ", { tagName: "BUTTON" });
  assert.ok(!L.S.playing, "Space on a button is left to the button");
  p.key("ArrowRight");
  assert.strictEqual(L.S.t, PAGES[1].start);
  assert.strictEqual($("page2").attrs["aria-pressed"], "true");
  p.key("ArrowLeft"); p.key("ArrowLeft");
  assert.strictEqual(L.S.t, PAGES[0].start, "stays on the first page");
  p.click("page4"); p.key("ArrowRight");
  assert.strictEqual(L.S.t, PAGES[3].start, "stays on the last page");
  p.key("Home");
  assert.ok(L.S.t === 0 && L.S.playing, "Home restarts");
  p.run(4); p.click("restart");
  assert.ok(L.S.t === 0 && L.S.playing);
}

/* ---- typing at the terminal ---- */
{
  const p = load();
  const { L, $ } = p;
  L.seek(30.1);
  p.key("d");
  p.type("dra");
  assert.ok(!L.S.playing, "typing holds the sequence");
  assert.strictEqual(p.tail(1)[0], ">dra", "the order is written on the screen");
  assert.ok(CREDITS.includes(p.tail(2)[0]), "and the name above it is finished");
  assert.ok(!p.key(" ", $("order")).prevented, "Space is a character inside an order");
  p.key("Escape", $("order"));
  assert.notStrictEqual(p.tail(1)[0], ">dra", "Escape clears it");

  p.order("draw cat");
  assert.deepStrictEqual(p.tail(3), [">draw cat", "DRAWN FROM MEMORY.", ""]);
  assert.strictEqual($("drawing").textContent, ART.cat);
  const before = L.creditsAt(L.S.t, [], false).shown;
  p.order("  PLAY ");
  p.run(0.8);
  assert.ok(L.S.playing);
  assert.strictEqual(p.list().at(-2 - (L.creditsAt(L.S.t, [], false).shown - before - 1)), "DRAWN FROM MEMORY.", "the list goes on under the answer");
  L.seek(36.3);
  assert.strictEqual($("drawing").textContent, ART.moth, "the next drawing takes its place back");

  p.order("moon");
  assert.strictEqual($("drawing").textContent, ART.moon, "a drawing by its name alone");
  p.order("draw constructor");
  assert.match($("credits").textContent, /NO DRAWING OF THAT/);
  p.order("page 3");
  assert.ok(L.S.t === PAGES[2].start && L.S.playing);
  for (const bad of ["page", "page 0", "page 5", "page 1.5", "page two"]) {
    p.order(bad);
    assert.strictEqual(p.tail(2)[0], "THERE ARE 4 PAGES.", bad);
  }
  p.order("<b>sudo</b>");
  assert.strictEqual(p.tail(2)[0], 'NOT AN ORDER. FILED UNDER "OTHER".');
  assert.ok($("credits").textContent.includes("><b>sudo</b>"), "written as text");
  const notes = L.S.notes.length;
  p.order("   ");
  assert.strictEqual(L.S.notes.length, notes, "an empty order prints nothing");
  p.order("help");
  assert.match($("credits").textContent, /PLAY {3}PAUSE {3}RESTART/);
  assert.ok(p.list().every((l) => l.length <= 46), "answers fit the panel");
  p.order("show keepers");
  assert.ok(L.S.t === 10 && L.S.playing && L.S.notes.length === 0);
  p.order("restart");
  assert.ok(L.S.t === 0 && L.S.playing);
  L.pause(); L.seek(3);
  p.order("pause");
  assert.deepStrictEqual(p.tail(3), [">pause", "PAUSED. TYPE PLAY TO GO ON.", ""], "works before the list starts");
}

/* ---- sound: off until asked for ---- */
{
  const p = load();
  p.run(12);
  assert.deepStrictEqual(p.made, { contexts: 0, tones: 0 });
  p.click("sound");
  p.run(3);
  assert.ok(p.made.contexts === 1 && p.made.tones > 5);
  p.order("sound off");
  const tones = p.made.tones;
  p.order("play"); p.run(3);
  assert.strictEqual(p.made.tones, tones);
}

/* ---- reduced motion: still, whole lines, moved by the visitor ---- */
{
  const p = load({ calm: true });
  const { L, $ } = p;
  assert.ok(!L.S.playing, "does not start by itself");
  assert.match($("letter").textContent, /And the light goes around\.\n$/, "shows a finished page");
  p.click("page2");
  assert.ok(!L.S.playing && /\(Mostly the stairs\.\)\n$/.test($("letter").textContent));
  L.seek(1);
  const seen = new Set();
  for (let t = 1; t < 7; t += 0.1) { L.seek(t); seen.add($("letter").textContent); }
  assert.strictEqual(seen.size, 2, "lines appear whole");
  const lists = new Set();
  for (let t = 10; t < 20; t += 0.1) { L.seek(t); lists.add($("credits").textContent); }
  assert.strictEqual(lists.size, 1, "the list turns by blocks");
}

/* ---- narrow screens: fewer rows, the cursor always in view ---- */
{
  const p = load({ narrow: true });
  p.L.pause();
  p.L.seek(107.4);
  assert.strictEqual(p.$("letter").textContent.split("\n").length, 12);
  assert.match(p.$("letter").textContent, /\(Mostly the stairs\.\)\n$/);
  assert.strictEqual(p.list().length, 7);
}

console.log("aperture-still-alive/test.js: all assertions passed");
