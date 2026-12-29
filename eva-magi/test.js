"use strict";
/* DOM-stub test for eva-magi/app.js, same approach as wopr/test.js: no
   jsdom, the page has no build step. Covers what the visitor can do: vote
   by keyboard and pointer, breach, counter-program at every moment of the
   breach, self-check, cards with the password, sync graph, cameras,
   navigation and prefers-reduced-motion.
   Run: node eva-magi/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

class El {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.parentNode = null;
    this.attrs = {};
    this.listeners = {};
    this.hidden = false;
    this.disabled = false;
    this.value = "";
    this.className = "";
    this.clientWidth = 1440;
    this._text = "";
  }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._text = String(v); this.children = []; }
  set innerHTML(v) { this.textContent = String(v).replace(/<[^>]+>/g, ""); }
  get firstChild() { return this.children[0] || null; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  focus() { this.focused = true; }
  fire(type, evt = {}) {
    if (this.disabled && type === "click") return;
    (this.listeners[type] || []).forEach((fn) => fn({ preventDefault() {}, ...evt }));
  }
  find(test) {
    if (test(this)) return this;
    for (const c of this.children) { const hit = c.find(test); if (hit) return hit; }
    return null;
  }
}

/* One page per call, with its own clock. */
function open({ reduced = false } = {}) {
  const ids = new Map();
  const find = (id) => {
    for (const root of ids.values()) { const hit = root.find((n) => n.id === id); if (hit) return hit; }
    return null;
  };
  const byId = (id) => {
    if (!ids.has(id)) { const made = find(id); if (made) return made; ids.set(id, new El("div")); }
    return ids.get(id);
  };
  let now = 0, seq = 1, queue = [];
  const window = {
    listeners: {},
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    matchMedia: () => ({ matches: reduced }),
  };
  const context = vm.createContext({
    window, console,
    document: { body: new El("body"), getElementById: byId, createElement: (t) => new El(t), createElementNS: (_, t) => new El(t) },
    setTimeout: (fn, ms) => { queue.push({ id: seq, at: now + ms, fn }); return seq++; },
    clearTimeout: (id) => { queue = queue.filter((t) => t.id !== id); },
  });
  for (const file of ["shapes.js", "app.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, file), "utf8"), context, { filename: file });
  }
  return {
    app: window.TRIAD, $: byId,
    press(key, target) { window.listeners.keydown.forEach((fn) => fn({ key, target, preventDefault() {} })); },
    /* runs the clock for `ms` */
    pass(ms) {
      const end = now + ms;
      for (;;) {
        const next = queue.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
        if (!next) break;
        queue = queue.filter((t) => t !== next);
        now = next.at;
        next.fn();
      }
      now = end;
    },
    pending: () => queue.length,
  };
}
const tones = (p) => [1, 2, 3].map((n) => p.app.s1.tone[n]).join(" ");
const said = (p) => p.$("s1Status").textContent;

/* ---- vote: against by default, as in the film ---- */
{
  const p = open();
  p.press("p");
  assert.strictEqual(p.app.s1.phase, "voting");
  assert.ok(p.$("s1Vote").disabled && p.$("s1Breach").disabled, "no second case while deliberating");
  p.press("p");
  p.press("b");
  assert.strictEqual(p.app.s1.phase, "voting", "keys respect the same limits as the buttons");
  p.pass(6000);
  assert.strictEqual(tones(p), "blue blue blue");
  assert.match(said(p), /rejected: 0 of 3/);

  /* majority, mixing keyboard, console button and the panel itself */
  p.press("1");
  assert.strictEqual(p.app.s1.phase, "idle", "a new vote opens a new round");
  p.press("p"); p.pass(6000);
  assert.match(said(p), /rejected: 1 of 3/, "one vote is not a majority");
  p.app.s1.panels[2].g.fire("click");
  p.$("s1Vote").fire("click");
  p.pass(6000);
  assert.match(said(p), /approved: 2 of 3/);
  assert.strictEqual(tones(p), "mint mint blue");
  p.$("s1Sage1").fire("click");
  p.press("p"); p.pass(6000);
  assert.match(said(p), /rejected: 1 of 3/, "a vote can be taken back");
}

/* ---- breach: right, top, then left until one cell holds ---- */
{
  const p = open();
  assert.ok(p.$("s1Enter").disabled, "nothing to answer yet");
  p.press("Enter");
  assert.strictEqual(p.app.s1.phase, "idle");
  p.press("b");
  assert.strictEqual(tones(p), "red blue blue");
  p.app.s1.panels[1].g.fire("click");
  assert.match(said(p), /captured/);
  p.pass(7000);
  assert.strictEqual(tones(p), "red red blue");
  let before = 0;
  for (let i = 0; i < 10; i++) {
    p.pass(1500);
    const held = p.app.s1.panels[3].taken.length;
    assert.ok(held >= before, "the intruder never loses ground by itself");
    before = held;
  }
  assert.ok(before > 100, "the traced blocks are on the panel");
  p.pass(20000);
  assert.strictEqual(p.app.s1.phase, "cornered");
  assert.match(said(p), /Press Enter/);
  p.pass(60000);
  assert.strictEqual(p.app.s1.phase, "cornered", "the last cell waits for the visitor");
  p.press("Enter");
  p.pass(5000);
  assert.strictEqual(tones(p), "blue blue blue");
  assert.match(said(p), /the three sages are back/);
  assert.strictEqual(p.pending(), 0, "no timers left");
  p.press("b");
  assert.strictEqual(p.app.s1.phase, "breach", "it can be played again");
}

/* ---- Enter works at any moment of the breach ---- */
for (const at of [0, 700, 3000, 7000, 9000, 15000, 25000]) {
  const p = open();
  p.press("b");
  p.pass(at);
  p.$("s1Enter").fire("click");
  p.$("s1Enter").fire("click");
  p.pass(6000);
  assert.strictEqual(tones(p), "blue blue blue", `recovered after ${at} ms`);
  assert.strictEqual(p.app.s1.phase, "ruled");
  assert.ok([1, 2, 3].every((n) => p.app.s1.panels[n].taken.length === 0), `no blocks left after ${at} ms`);
  assert.strictEqual(p.pending(), 0);
}

/* ---- a focused button keeps its own Enter; typing is not a command ---- */
{
  const p = open();
  p.press("b");
  p.press("Enter", { tagName: "BUTTON" });
  assert.strictEqual(p.app.s1.phase, "breach");
  p.press("2", { tagName: "INPUT" });
  assert.doesNotMatch(said(p), /will vote/);
}

/* ---- cameras ---- */
{
  const p = open();
  const svg = p.$("s1Screen").children[0];
  p.press("c");
  assert.strictEqual(p.app.s1.camera, "wide");
  assert.match(svg.getAttribute("style"), /matrix3d\([-\d.,e]+\)/);
  p.press("c"); p.press("c");
  assert.strictEqual(p.app.s1.camera, "flat");
  assert.strictEqual(svg.getAttribute("style"), "");
}

/* ---- self-check ---- */
{
  const p = open();
  const lit = () => [1, 2, 3].filter((n) => p.app.s2.lit[n]).join("");
  p.press("F2");
  assert.strictEqual(p.app.view, "s2");
  assert.strictEqual(lit(), "23", "first frame of IN 1:43");
  const seen = new Set();
  for (let i = 0; i < 8; i++) { p.pass(600); seen.add(lit()); }
  assert.ok(["", "1", "2", "3", "23"].every((s) => seen.has(s)), "lit in turn");
  p.press(" ");
  const held = lit();
  p.pass(5000);
  assert.strictEqual(lit(), held, "held");
  p.app.s2.units[1].fire("click");
  assert.notStrictEqual(lit(), held);
  p.press(" ");
  p.press("F1");
  assert.strictEqual(p.pending(), 0, "the check stops when leaving");
}

/* ---- warnings and password ---- */
{
  const p = open();
  p.press("F3");
  const first = p.app.s3.card;
  const seen = new Set([first]);
  for (let i = 0; i < 7; i++) { p.press("ArrowRight"); seen.add(p.app.s3.card); }
  assert.strictEqual(seen.size, 8);
  p.press("ArrowRight");
  assert.strictEqual(p.app.s3.card, first, "wraps around");
  p.press("ArrowLeft");
  assert.strictEqual(p.app.s3.card, "trace");
  const clock = p.app.s3.clocks[0].textContent;
  p.pass(600);
  assert.notStrictEqual(p.app.s3.clocks[0].textContent, clock, "the counters run");
  p.$("s3-password").fire("click");
  assert.strictEqual(p.$("s3Form").hidden, false);
  const x = Number(p.app.s3.cursor.getAttribute("x"));
  p.$("s3Input").value = "abc";
  p.$("s3Input").fire("input");
  assert.ok(Number(p.app.s3.cursor.getAttribute("x")) > x, "the cursor follows the typing");
  p.$("s3Form").fire("submit");
  assert.strictEqual(p.app.s3.card, "error", "PASSWORD cuts to ERROR");
  assert.strictEqual(p.$("s3Form").hidden, true);
  assert.strictEqual(p.$("s3Input").value, "", "the password is not kept");
  p.$("s3Screen").children[0].fire("click");
  assert.notStrictEqual(p.app.s3.card, "error", "a click moves on");
}

/* ---- sync ---- */
{
  const p = open();
  p.press("F4");
  const svg = p.$("s4Screen").children[0];
  for (let i = 0; i < 4; i++) p.press("ArrowLeft");
  assert.match(svg.getAttribute("class"), /synced/);
  svg.fire("pointerdown", { clientX: 100, pointerId: 1 });
  svg.fire("pointermove", { clientX: 200 });
  assert.strictEqual(p.app.s4.phase, 100, "drag");
  assert.doesNotMatch(svg.getAttribute("class"), /synced/);
  svg.fire("pointermove", { clientX: 9000 });
  assert.strictEqual(p.app.s4.phase, 300, "limited");
  svg.fire("pointerup");
  svg.fire("pointermove", { clientX: 0 });
  assert.strictEqual(p.app.s4.phase, 300, "released");
  p.$("s4Phase").value = "-45";
  p.$("s4Phase").fire("input");
  assert.strictEqual(p.app.s4.phase, -45);
}

/* ---- prefers-reduced-motion: same outcome, nothing blinks ---- */
{
  const p = open({ reduced: true });
  p.press("p");
  for (let i = 0; i < 17; i++) {
    p.pass(100);
    assert.ok([1, 2, 3].every((n) => p.app.s1.panels[n].lit), "panels stay lit");
  }
  p.pass(500);
  assert.match(said(p), /rejected/);
  p.press("b");
  p.pass(40000);
  assert.strictEqual(p.app.s1.phase, "cornered");
  assert.strictEqual(p.pending(), 0, "the last cell does not blink");
  p.press("Enter");
  p.pass(6000);
  assert.strictEqual(tones(p), "blue blue blue");
  p.press("F2");
  assert.strictEqual(p.pending(), 0, "the check waits for the visitor");
  p.press("F3");
  p.$("s3-trace").fire("click");
  assert.strictEqual(p.pending(), 0, "the counters are still");
}

console.log("eva-magi/test.js: all assertions passed");
