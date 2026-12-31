"use strict";
/* DOM-stub test for kitt-dash. Covers talking to the car and the movement of
   the voice module against what the dossier measured on the film, the modes and
   the keys by keyboard and pointer, power, sound off by default, reduced motion,
   and the film's names staying out of the interface.
   Run: node kitt-dash/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html"), shapes = read("shapes.js"), app = read("app.js");

function load({ reduced = false } = {}) {
  const ids = new Map();
  let drawn = "";
  class El {
    constructor(id) {
      this.id = id; this.attrs = {}; this.listeners = {}; this.dataset = {}; this.textContent = ""; this.value = ""; this.set = new Set();
      this.classList = { toggle: (c, on) => { if (on) this.set.add(c); else this.set.delete(c); } };
    }
    /* Drawings add ids to the page, like in a browser. */
    set innerHTML(v) {
      assert.ok(!/NaN|undefined|Infinity/.test(v), "bad drawing in " + this.id);
      drawn += v;
      for (const m of v.matchAll(/\bid="([^"]+)"/g)) ids.set(m[1], new El(m[1]));
    }
    setAttribute(k, v) { assert.ok(!/NaN|undefined/.test(v), `bad ${k} in ${this.id}`); this.attrs[k] = v; if (k === "class") this.set = new Set(v.split(" ")); }
    addEventListener(t, fn) { this.listeners[t] = fn; }
    focus() { document.activeElement = this; } blur() { document.activeElement = null; }
  }
  for (const m of html.matchAll(/\bid="([^"]+)"/g)) { assert.ok(!ids.has(m[1]), "repeated id " + m[1]); ids.set(m[1], new El(m[1])); }
  const document = { activeElement: null, listeners: {}, getElementById: (id) => ids.get(id) ?? null, addEventListener(t, fn) { this.listeners[t] = fn; } };
  const heard = [];
  class AudioContext {
    constructor() { heard.push("context"); this.currentTime = 0; this.destination = {}; }
    param() { return { value: 0, setTargetAtTime() {} }; }
    createOscillator() { return { frequency: this.param(), connect() {}, start() { heard.push("start"); }, stop() { heard.push("stop"); } }; }
    createGain() { return { gain: this.param(), connect() {} }; }
    createBiquadFilter() { return { frequency: this.param(), Q: this.param(), connect() {} }; }
    resume() {}
  }
  const window = { AudioContext, listeners: {}, addEventListener(t, fn) { this.listeners[t] = fn; }, matchMedia: () => ({ matches: reduced }) };
  let now = 0, frames = new Map(), seq = 0;
  const box = vm.createContext({ window, document, console, performance: { now: () => now },
    requestAnimationFrame: (fn) => { frames.set(++seq, fn); return seq; }, cancelAnimationFrame: (id) => { frames.delete(id); } });
  vm.runInContext(shapes, box, { filename: "shapes.js" });
  vm.runInContext(app, box, { filename: "app.js" });
  const on = (id) => ids.get(id).set.has("on");
  const G = window.GARNET;
  const column = (c) => Array.from({ length: 18 }, (_, i) => on(`bar${c}_${i}`));
  const say = ids.get("say");
  return {
    G, S: G.S, ids, on, column, heard, drawn: () => drawn, pending: () => frames.size,
    text: (id) => ids.get(id).textContent, attr: (id, k) => ids.get(id).attrs[k],
    wait(seconds, each = () => {}) {
      const until = now + seconds * 1000;
      while (now < until - 1e-6) { now += 1000 / 60; const due = [...frames.values()]; frames = new Map(); due.forEach((fn) => fn(now)); each(); }
    },
    talk(words) { say.value = words; let stopped = false; ids.get("talk").listeners.submit({ preventDefault() { stopped = true; } }); assert.ok(stopped, "the form must not leave the page"); },
    click(data) { document.listeners.click({ target: { closest: () => ({ dataset: data }) } }); },
    key(key, target = null, extra = {}) { window.listeners.keydown({ key, target, preventDefault() {}, ...extra }); },
    number: (id, count) => Array.from({ length: count }, (_, i) => {
      const segs = [..."abcdefg"].filter((s) => on(id + i + s)).join("");
      return { abcdef: 0, bc: 1, abdeg: 2, abcdg: 3, bcfg: 4, acdfg: 5, cdefg: 6, abc: 7, abcdefg: 8, abcfg: 9 }[segs] ?? "?";
    }).join(""),
  };
}
const height = (column) => column.filter(Boolean).length;
const plain = (v) => JSON.parse(JSON.stringify(v));   /* out of the vm */

/* ---- the voice against the film (A-) ---- */
{
  const { G } = load();
  const phrases = ["Pursuit. Hold on to something that is bolted down.", "Here is the map. The arrow is us.", "Scanning ahead. One warm shape by the window.", "Fourteen volts at the bus. Charging nicely."];
  let changes = 0, frames = 0, gaps = [], drops = 0;
  for (const p of phrases) {
    const t = plain(G.speech(p));
    assert.deepStrictEqual(t, plain(G.speech(p)), "a phrase always moves the bars the same way");
    for (const [l, c, r] of t) {
      assert.ok([l, c, r].every((v) => v % 2 === 0 && v >= 0 && v <= 18), "even, from 0 to 18");
      assert.ok(c === 0 ? l + r === 0 : c > l && c > r, `the centre is the tallest: ${l} ${c} ${r}`);
      assert.ok(r - l >= 0 && r - l <= 4, "the right side is up to 4 more than the left");
      if (c >= 12) gaps.push(c - l);
    }
    t.forEach((v, i) => { if (i && v[1] !== t[i - 1][1]) changes += 1; if (i && !v[1] && t[i - 1][1] > 2) drops += 1; });
    frames += t.length;
    assert.ok(Math.max(...t.map((v) => v[1])) >= 16, "speech reaches the top");
    assert.deepStrictEqual(t.at(-1).slice(0, 3), [0, 0, 0], "it ends in silence");
  }
  const rate = changes / frames * 30;
  assert.ok(rate > 14 && rate < 24, `about 19 changes a second, got ${rate.toFixed(1)}`);
  assert.ok(gaps.every((g) => g >= 6 && g <= 10), "sides 6 to 10 shorter than the centre");
  assert.ok(drops > 4, "dark frames between words");
  assert.notDeepStrictEqual(plain(G.speech("north")), plain(G.speech("south")), "other words, other movement");
}

/* ---- talking moves the module, from the middle out ---- */
{
  const t = load();
  t.wait(12);
  assert.deepStrictEqual([0, 1, 2].map((c) => height(t.column(c))), [0, 2, 0], "silence: two segments in the centre (A-, dossier)");
  t.talk("Where are we?");
  assert.match(t.text("reply"), /map/); assert.strictEqual(t.text("you"), "Where are we?");
  assert.strictEqual(t.ids.get("say").value, "", "the field is empty again");
  assert.ok(t.on("scrMap") && !t.on("scrStatus"), "the monitor answers too");
  const seen = new Set();
  t.wait(2, () => {
    const cols = [0, 1, 2].map(t.column);
    cols.forEach((c) => assert.deepStrictEqual(c, [...c].reverse(), "lit from the middle out"));
    seen.add(cols.map(height).join());
  });
  assert.ok(seen.size > 12, "the columns move while it talks");
  t.wait(10);
  assert.deepStrictEqual([0, 1, 2].map((c) => height(t.column(c))), [0, 2, 0], "and rest at the end");
}

/* ---- phrases ---- */
{
  const t = load();
  const cases = [["how are you?", "status"], ["SCAN   ahead", "scan"], ["show me the car", "wire"], ["test a fault", "fault"], ["repair", "status"], ["navigate", "map"]];
  for (const [phrase, screen] of cases) { t.talk(phrase); assert.strictEqual(t.S.screen, screen, phrase); }
  t.talk("turn west"); assert.strictEqual(t.S.heading, "W"); assert.ok(t.on("goW") && !t.on("goN") && t.on("wayW7") && !t.on("wayW8"));
  t.talk("drive at 80"); assert.strictEqual(t.S.target, 80); assert.strictEqual(t.S.mode, "normal");
  t.talk("go 999"); assert.strictEqual(t.S.target, 300, "the scale ends at 300");
  t.talk("see you later"); assert.match(t.text("reply"), /Goodbye/);
  t.talk("   "); assert.match(t.text("reply"), /listening/);
  t.talk("<b>zxqv</b>"); assert.strictEqual(t.text("you"), "<b>zxqv</b>", "shown as text"); assert.ok(t.text("reply").length > 10, "unknown words get an answer");
  t.talk("fault"); t.talk("status"); assert.ok(t.on("gauge0_0") && !t.on("gauge0_1") && t.on("gauge1_0") && !t.on("gauge1_1") && t.on("gauge4_2"), "two low gauges, like ok_s4_monitor_status");
  t.talk("help"); assert.match(t.text("reply"), /pursuit/);
}

/* ---- modes: lamp, keys, pointer, speed ---- */
{
  const t = load();
  const lamp = () => [0, 1, 2].filter((i) => t.on("lamp" + i));
  assert.deepStrictEqual(lamp(), [0]); assert.strictEqual(t.number("mph", 3), "000");
  t.click({ do: "pursuit" });
  assert.deepStrictEqual(lamp(), [2], "PURSUIT replaces NORMAL"); assert.strictEqual(t.attr("tap2", "aria-pressed"), "true"); assert.strictEqual(t.attr("tap0", "aria-pressed"), "false");
  t.wait(2); assert.ok(Math.abs(t.S.speed - 22) < 1.5, `11 mph a second (A-), got ${t.S.speed / 2}`);
  t.wait(20); assert.strictEqual(t.number("mph", 3), "159");
  t.key("h"); t.wait(14); assert.strictEqual(t.number("mph", 3), "289"); assert.ok(t.on("boost") && t.on("scrMessage"));
  assert.strictEqual([...Array(14).keys()].filter((i) => t.on("strip" + i)).length, 14, "289 lights the whole strip (A-)");
  t.key("b"); assert.ok(t.on("brake") && t.on("boost"), "both units lit, like ok_s4_aux_on");
  t.wait(5); assert.strictEqual(t.number("mph", 3), "000"); assert.ok(!t.on("brake") && t.S.boost, "the brake goes out when it stops");
  t.key("a"); assert.deepStrictEqual(lamp(), [1]); t.wait(6); assert.strictEqual(t.number("mph", 3), "054", "cruise holds 54 (A-)"); assert.ok(!t.on("boost"));
  t.key("N"); assert.deepStrictEqual(lamp(), [0]);
  t.key("p", t.ids.get("say")); assert.deepStrictEqual(lamp(), [0], "typing is not a shortcut");
  t.key("p", null, { ctrlKey: true }); assert.deepStrictEqual(lamp(), [0], "browser shortcuts are left alone");
  assert.deepStrictEqual([0, 12, 55, 289, 300].map(t.G.strip), [0, 3, 9, 14, 14], "strip lights as in the frames");
  /* every button of the page does something */
  for (const m of html.matchAll(/data-do="([^"]+)"/g)) if (!/power|sound/.test(m[1])) { t.ids.get("reply").textContent = ""; t.click({ do: m[1] }); assert.ok(t.text("reply"), m[1] + " answers"); }
  for (const m of html.matchAll(/data-say="([^"]+)"/g)) { t.click({ say: m[1] }); assert.ok(!/handbook|no answer|another way/.test(t.text("reply")), m[1] + " is understood"); }
}

/* ---- power ---- */
{
  const t = load();
  t.talk("pursuit"); t.wait(1); t.click({ do: "power" }); t.wait(.2);
  assert.strictEqual(t.pending(), 0, "nothing runs when it is off");
  /* the gauges sit inside scrStatus, which is itself off */
  const lit = [...t.ids.values()].filter((e) => e.set.has("on") && !e.id.startsWith("gauge")).map((e) => e.id);
  assert.deepStrictEqual(lit, [], "all dark");
  t.key("p"); t.click({ do: "map" }); t.talk("pursuit"); t.talk(""); assert.strictEqual(t.S.mode, "normal", "off means off"); assert.strictEqual(t.text("reply"), "");
  t.talk("wake up"); t.wait(.5); assert.ok(t.on("lamp0") && t.on("scrStatus") && t.pending() === 1);
}

/* ---- sound: off by default, stops with the power ---- */
{
  const t = load();
  t.talk("hello"); t.wait(1); assert.deepStrictEqual(t.heard, [], "silent until asked");
  t.click({ do: "sound" }); assert.deepStrictEqual(t.heard.slice(0, 2), ["context", "start"]); assert.strictEqual(t.attr("sound", "aria-pressed"), "true");
  const n = t.heard.length; t.click({ do: "sound" }); assert.strictEqual(t.heard.at(-1), "stop"); t.talk("hello"); assert.strictEqual(t.heard.length, n + 1, "silent again");
}

/* ---- reduced motion ---- */
{
  const t = load({ reduced: true });
  t.talk("scan ahead"); let last = "", moves = 0;
  t.wait(3, () => { const h = [0, 1, 2].map((c) => height(t.column(c))).join(); if (h !== last) moves += 1; last = h; });
  assert.ok(moves >= 2 && moves <= 7, `at most two steps a second, got ${moves} in 3 s`);
  assert.strictEqual(t.attr("spot", "transform"), "translate(0 0)");
  t.talk("show me the car"); const car = t.attr("wire", "d"); t.wait(2); assert.strictEqual(t.attr("wire", "d"), car, "the car does not turn");
  t.talk("pursuit"); t.wait(20); assert.strictEqual(t.number("mph", 3), "159", "the figures still arrive");
}

/* ---- homage: no names of the series on the page, no network ---- */
{
  const t = load();
  const page = html.replace(/<!--[\s\S]*?-->/g, "").replace("../docs/kitt-dash.html", "");
  assert.ok(!/k\.?i\.?t\.?t|knight|michael|super pursuit|hasselhoff/i.test(page + t.drawn()), "own names only");
  for (const [name, src] of [["index.html", html], ["style.css", read("style.css")], ["shapes.js", shapes], ["app.js", app]]) assert.ok(!/https?:|fetch\(|@import|url\((?!#)/.test(src), name + " makes no requests");
}

console.log("kitt-dash/test.js: all assertions passed");
