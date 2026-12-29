"use strict";
/* DOM-stub test for lost-swan/app.js: early keys, typing, a wrong and a right
   sequence, the last instant, the dark screen and the new start, the clock on
   hold, the keyboard of the page, the measured layout, the sound off by default,
   and nothing of the series in what the visitor reads.
   Run: node lost-swan/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const source = read("app.js"), html = read("index.html");

function page() {
  const notes = [];
  let now = 0, tick = null, focused = null;
  class El {
    constructor() {
      this.listeners = {}; this.attrs = {}; this.children = []; this.textContent = ""; this.className = ""; this.vars = {};
      this.style = { setProperty: (k, v) => { this.vars[k] = v; } };
      this.classList = { add() {}, remove() {} };
    }
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
    dispatch(type, e = {}) { (this.listeners[type] || []).forEach((fn) => fn({ preventDefault() { this.defaultPrevented = true; }, target: this, ...e })); }
    setAttribute(k, v) { this.attrs[k] = v; }
    appendChild(c) { this.children.push(c); return c; }
    focus() { focused = this; }
    closest() { return this.isControl ? this : null; }
  }
  const ids = new Map();
  const byId = (id) => {
    assert.ok(html.includes(`id="${id}"`), `index.html has #${id}`);
    if (!ids.has(id)) ids.set(id, new El());
    return ids.get(id);
  };
  const win = new El();
  const param = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  win.AudioContext = class {
    constructor() { this.currentTime = 0; }
    resume() {}
    createGain() { return { gain: param, connect: (n) => n }; }
    createOscillator() { return { frequency: param, connect: (n) => n, start: (t) => notes.push(t), stop() {} }; }
  };
  vm.runInNewContext(source, {
    window: win, document: { getElementById: byId, createElement: () => new El() },
    performance: { now: () => now }, setInterval: (fn) => { tick = fn; }, setTimeout: (fn) => fn(),
  }, { filename: "app.js" });
  const V = win.VETLLA;
  const key = (k, extra = {}) => {
    const e = { key: k, prevented: false, preventDefault() { this.prevented = true; }, target: new El(), ...extra };
    win.listeners.keydown.forEach((fn) => fn(e));
    return e;
  };
  return {
    V, S: V.S, byId, notes, key,
    focused: () => focused,
    type: (text) => { for (const c of text) key(c); },
    wait: (ms) => { for (; ms > 0; ms -= 100) { now += Math.min(100, ms); tick(); } },
    jump: (ms) => { now += ms; }, /* time passes and the page has not looked yet */
    deck: (name) => byId("keys").children[V.KEYS.findIndex((k) => k.name === name)],
    status: () => byId("status").textContent,
    open() { byId("skip").dispatch("click"); assert.ok(V.isOpen()); },
  };
}

/* ---- too early: no trace on the screen, told in the controls ---- */
{
  const p = page(), { V, S } = p;
  assert.strictEqual(p.byId("time").textContent, "2:08");
  p.type("7 12"); p.key("Enter");
  assert.strictEqual(V.shown(), ">:");
  assert.strictEqual(p.status(), V.SAY.early);
  p.wait(7900); assert.ok(!V.isOpen());
  p.wait(100); assert.ok(V.isOpen(), "open at exactly two minutes");
  assert.strictEqual(p.status(), V.SAY.open);
  assert.match(p.byId("set").className, /open/);
  p.key("7"); assert.strictEqual(S.line, "7");
}

/* ---- typing, by keyboard and by the two sets of buttons ---- */
{
  const p = page(), { V, S } = p;
  p.open();
  assert.strictEqual(p.focused(), p.byId("set"), "the skip button leaves the focus on the set");
  p.key(" "); assert.strictEqual(S.line, "", "no space first");
  p.type("7 13"); p.key("Backspace"); p.key("2");
  assert.strictEqual(V.shown(), ">: 7 12");
  p.key("ArrowLeft"); p.key("ArrowLeft"); assert.strictEqual(S.line, "7 ");
  p.deck("1").dispatch("click"); p.deck("2").dispatch("click"); p.deck("SPACE").dispatch("click"); p.deck("9").dispatch("click"); p.deck("←").dispatch("click");
  assert.strictEqual(S.line, "7 12 ");
  p.byId("pad").children.find((b) => b.textContent === "8").dispatch("click");
  assert.strictEqual(S.line, "7 12 8");
  p.key("a"); p.deck("SHIFT").dispatch("click");
  assert.strictEqual(S.line, "7 12 8"); assert.strictEqual(p.status(), V.SAY.other);
  p.type("9".repeat(60)); assert.strictEqual(S.line.length, V.MAX); assert.strictEqual(p.status(), V.SAY.full);
  /* the longest line, with its cursor, ends before the post */
  const d = p.byId("cursorEdge").attrs.d.match(/^M([\d.]+) [\d.]+h([\d.]+)/);
  assert.ok(+d[1] + +d[2] < 700, "the line fits in the tube");
}

/* ---- wrong, empty and right ---- */
{
  const p = page(), { V, S } = p;
  p.open(); p.key("Enter"); assert.strictEqual(p.status(), V.SAY.empty);
  for (const bad of ["7 12 19 31 38", "54 38 31 19 12 7", "71219313854", V.SEQUENCE + " 1"]) {
    p.type(bad); const left = S.left; p.key("Enter");
    assert.strictEqual(p.status(), V.SAY.wrong); assert.strictEqual(V.shown(), ">:"); assert.strictEqual(S.left, left, "the time still runs");
  }
  p.type("  7  12 19 31 38 54 "); p.deck("EXECUTE").dispatch("click");
  assert.strictEqual(p.status(), V.SAY.taken); assert.strictEqual(S.left, V.ROUND);
  assert.strictEqual(p.byId("time").textContent, "11:00");
  assert.strictEqual(V.shown(), ">:");
  p.key("7"); assert.strictEqual(p.status(), V.SAY.early, "a new round is closed again");
}

/* ---- the last instant, zero, and a new start ---- */
{
  const p = page(), { V, S } = p;
  p.open(); p.wait(V.WINDOW - V.QUICK); assert.strictEqual(p.status(), V.SAY.quick);
  p.type(V.SEQUENCE); p.jump(V.QUICK - 1); p.key("Enter");
  assert.strictEqual(S.left, V.ROUND, "one millisecond is enough");
  p.open(); p.type(V.SEQUENCE); p.jump(V.WINDOW); p.key("Enter");
  assert.ok(S.out, "zero is too late, even if the page had not looked");
  assert.strictEqual(S.line, ""); assert.strictEqual(p.byId("time").textContent, "none");
  assert.match(p.byId("set").className, /out/);
  p.key("7"); assert.strictEqual(S.line, ""); assert.strictEqual(p.status(), V.SAY.dark);
  assert.strictEqual(p.byId("skip").textContent, "Light it again");
  p.byId("skip").dispatch("click");
  assert.ok(!S.out); assert.strictEqual(S.left, V.FIRST); assert.ok(!V.isOpen());
}

/* ---- clock on hold; skipping cannot give time back ---- */
{
  const p = page(), { V, S } = p;
  p.open(); p.wait(5000); const left = S.left;
  p.byId("skip").dispatch("click"); assert.strictEqual(S.left, left);
  p.byId("hold").dispatch("click"); p.wait(20 * 60000); assert.strictEqual(S.left, left);
  p.key("7"); assert.strictEqual(S.line, "7", "typing still works on hold");
  p.byId("hold").dispatch("click"); p.wait(1000); assert.strictEqual(S.left, left - 1000);
}

/* ---- keys of the page that are not the terminal's ---- */
{
  const p = page(), { S } = p;
  p.open();
  assert.ok(!p.key("7", { ctrlKey: true }).prevented); assert.ok(!p.key("Tab").prevented); assert.ok(!p.key("ArrowDown").prevented);
  assert.strictEqual(S.line, "");
  const control = Object.assign(p.byId("sound"), { isControl: true });
  p.key("7", { target: control }); assert.strictEqual(S.line, "7"); assert.strictEqual(p.focused(), p.byId("set"));
  assert.ok(!p.key(" ", { target: control }).prevented, "a focused control keeps Space and Enter");
  assert.ok(!p.key("Enter", { target: control }).prevented); assert.strictEqual(S.line, "7");
  p.key("Enter", { repeat: true }); assert.strictEqual(S.line, "7", "a held Enter does not execute");
}

/* ---- sound: off by default, alarm only while the terminal listens ---- */
{
  const p = page(), { V } = p;
  p.open(); p.type("7 12"); p.wait(5000); assert.strictEqual(p.notes.length, 0);
  p.byId("sound").dispatch("click"); p.wait(4800); const slow = p.notes.length; assert.ok(slow > 0);
  p.wait(V.WINDOW - V.QUICK); p.notes.length = 0; p.wait(4800); assert.ok(p.notes.length > slow, "it hurries at the end");
  p.type(" 19 31 38 54"); p.key("Enter"); p.notes.length = 0; p.wait(60000); assert.strictEqual(p.notes.length, 0);
}

/* ---- layout measured on the corrected frame, in its units ---- */
{
  const p = page(), { V } = p;
  const at = (id) => p.byId(id).attrs.d.match(/^M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)/).slice(1).map(Number);
  const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, frame ${b}`);
  const [x, y, w, h] = at("cursorEdge");
  near(at("textEdge")[0], 107, 3, "prompt, left"); near(x, 138, 3, "cursor, left"); near(x + w, 156, 4, "cursor, right"); near(y, 107, 3, "line, top"); near(h, 38, 3, "line, height");
  const row = (name) => V.KEYS.filter((k) => k.y === V.KEYS.find((q) => q.name === name).y).length;
  assert.deepStrictEqual([row("1"), row("Q"), row("A"), row("Z")], [13, 13, 13, 12]);
  const mid = (name) => { const k = V.KEYS.find((q) => q.name === name); return k.x + k.w / 2; };
  near(mid("1"), 225, 4, "first key"); near(mid("ESC"), 198, 4, "second row"); near(mid("CTRL"), 213, 4, "third row"); near(mid("EXECUTE"), 840, 9, "EXECUTE");
  for (const a of V.KEYS) for (const b of V.KEYS) if (a !== b && a.y === b.y) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x, `${a.name} and ${b.name} overlap`);
}

/* ---- a homage: nothing of the series in what the visitor reads ---- */
{
  const p = page(), { V } = p;
  const visible = [html.replace(/<!--[\s\S]*?-->/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]*>/g, " "), ...(html.match(/aria-label="[^"]*"/g)), ...Object.values(V.SAY), ...V.KEYS.map((k) => k.name)].join(" ");
  assert.doesNotMatch(visible, /\b(lost|dharma|swan|hanso|oceanic|desmond|locke|hatch|system failure)\b/i);
  for (const n of V.SEQUENCE.split(" ").concat(String(V.ROUND / 60000))) assert.ok(!["4", "8", "15", "16", "23", "42", "108"].includes(n), n);
  assert.strictEqual(V.SEQUENCE.split(" ").length, 6);
  assert.doesNotMatch(html + read("style.css") + source, /https?:\/\//, "no request to other hosts");
  assert.match(read("style.css"), /prefers-reduced-motion: reduce\)[\s\S]*#cursor \{ animation: none/);
}

console.log("lost-swan/test.js: all assertions passed");
