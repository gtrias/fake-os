"use strict";
/* DOM-stub test for blade-runner/app.js — covers the declared interaction:
   tribute commands (move/zoom/stop/back/print), cross movement,
   ZM/NS/EW counters, moving state (cyan) vs rest, concentric
   rectangles, copy output and keyboard/buttons. Same stub pattern
   as tron/test.js, with a virtual clock for setTimeout/setInterval. */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

class ClassList {
  constructor(el) { this.el = el; this.set = new Set(); }
  add(...c) { c.forEach((x) => this.set.add(x)); }
  remove(...c) { c.forEach((x) => this.set.delete(x)); }
  contains(c) { return this.set.has(c); }
  toggle(c, force) {
    const on = force === undefined ? !this.set.has(c) : !!force;
    if (on) this.add(c); else this.remove(c);
    return on;
  }
}

class El {
  constructor(tag) {
    this.tagName = tag;
    this.nodeType = 1;
    this.children = [];
    this.parentNode = null;
    this.listeners = {};
    this.attrs = {};
    this.style = {};
    this.hidden = false;
    this._text = null;
    this._className = "";
    this.classList = new ClassList(this);
  }
  get textContent() {
    if (this._text != null) return this._text;
    return this.children.map((c) => (c.nodeType === 3 ? c.data : c.textContent)).join("");
  }
  set textContent(v) { this._text = String(v); this.children = []; }
  get className() { return this._className; }
  set className(v) {
    this._className = v;
    this.classList.set = new Set(String(v).split(/\s+/).filter(Boolean));
  }
  get firstChild() { return this.children[0] || null; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  removeChild(c) {
    this.children = this.children.filter((x) => x !== c);
    c.parentNode = null;
    return c;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  dispatch(type, evt) { (this.listeners[type] || []).forEach((fn) => fn(evt)); }
}

const ids = new Map();
function byId(id) {
  if (!ids.has(id)) ids.set(id, new El("div"));
  return ids.get(id);
}

const documentStub = {
  body: new El("body"),
  getElementById: byId,
  createElement: (tag) => new El(tag),
  createElementNS: (ns, tag) => new El(tag),
  createTextNode: (data) => ({ nodeType: 3, data: String(data), parentNode: null }),
};

const windowStub = { listeners: {} };
windowStub.addEventListener = (type, fn) => {
  (windowStub.listeners[type] ??= []).push(fn);
};
windowStub.matchMedia = () => ({ matches: false, addEventListener() {} });

/* virtual clock: captures setTimeout/setInterval and runs them in order */
let timers = [];
let seq = 1;
let now = 0;
globalThis.setTimeout = (fn, ms = 0) => {
  const id = seq++;
  timers.push({ id, fn, at: now + ms, int: 0 });
  return id;
};
globalThis.setInterval = (fn, ms = 1) => {
  const id = seq++;
  timers.push({ id, fn, at: now + ms, int: ms || 1 });
  return id;
};
globalThis.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); };
globalThis.clearInterval = globalThis.clearTimeout;
function advance(ms) {
  const end = now + ms;
  for (;;) {
    const due = timers
      .filter((t) => t.at <= end)
      .sort((a, b) => a.at - b.at || a.id - b.id)[0];
    if (!due) break;
    now = due.at;
    due.fn();
    if (due.int) due.at = now + due.int;
    else timers = timers.filter((t) => t !== due);
  }
  now = end;
}

globalThis.document = documentStub;
globalThis.window = windowStub;

const appSrc = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
vm.runInThisContext(appSrc, { filename: "app.js" });

const ESPER = globalThis.window.ESPER;
const ro = (id) => byId(id).textContent;
const scaleOf = (el) => parseFloat(String(el.style.transform).match(/scale\(([\d.]+)\)/)?.[1] || "1");
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) =>
    fn({ key, preventDefault() {} }));
}

/* ---- boot: wide view in colour ---- */
assert.strictEqual(ro("roZm"), "0000");
assert.strictEqual(ro("roNs"), "0500");
assert.strictEqual(ro("roEw"), "0500");
assert.ok(!documentStub.body.classList.contains("moving"), "at rest: no cyan");
assert.strictEqual(byId("crossH").style.top, "50%");
assert.strictEqual(byId("crossV").style.left, "50%");
assert.strictEqual(scaleOf(byId("feed")), 1);

/* ---- MOVE: cross, NS/EW counters, jump; zoom does not move (A-) ---- */
ESPER.command("move");
advance(300);
assert.ok(documentStub.body.classList.contains("moving"), "in motion: cyan");
advance(3000);
assert.ok(!documentStub.body.classList.contains("moving"), "at rest: back to colour");
assert.strictEqual(ro("roNs"), "0160");
assert.strictEqual(ro("roEw"), "0570");
assert.strictEqual(ro("roZm"), "0000", "lateral move does not touch zoom");
assert.strictEqual(byId("crossH").style.top, "16%");
assert.strictEqual(byId("crossV").style.left, "57%");

/* ---- ZOOM: ZM counter + concentric rectangles ---- */
ESPER.command("zoom");
advance(300);
assert.ok(byId("zoomRects").classList.contains("active"), "rectangles active when zooming");
assert.strictEqual(byId("zoomRects").style.left, "57%");
assert.strictEqual(byId("zoomRects").style.top, "16%");
advance(3000);
assert.strictEqual(ro("roZm"), "0050");
assert.ok(scaleOf(byId("feed")) > 1.7, "the image jumps to the new framing");

ESPER.command("zoom");
advance(3000);
assert.strictEqual(ro("roZm"), "0150", "second zoom: 50 -> 150");

/* ---- STOP mid-way: the image stays where it is (A-) ---- */
ESPER.command("move");
advance(200);
const frozen = { ns: ro("roNs"), ew: ro("roEw") };
ESPER.command("stop");
advance(3000);
assert.ok(!documentStub.body.classList.contains("moving"));
assert.strictEqual(ro("roNs"), frozen.ns, "counter frozen where it was");
assert.strictEqual(ro("roEw"), frozen.ew);
assert.ok(/^\d{4}$/.test(ro("roNs")) && /^\d{4}$/.test(ro("roEw")), "four digits");

/* ---- BACK: undoes the last operation ---- */
ESPER.command("back");
advance(3000);
assert.strictEqual(ro("roZm"), "0150", "back to the saved zoomed state");
assert.ok(Math.abs(scaleOf(byId("feed")) - 3.24) < 0.01, "1.8 * 1.8");

/* ---- PRINT: the instant copy comes out with the enlarged face ---- */
ESPER.command("print");
advance(2500);
assert.strictEqual(byId("print").hidden, false, "the copy comes out of the slot");
assert.ok(byId("print").classList.contains("out"));
assert.ok(!documentStub.body.classList.contains("printing"));
assert.strictEqual(byId("printImg").style.transformOrigin, "57% 16%",
  "the copy frames the current point (face if no zoom)");
assert.strictEqual(byId("printImg").style.transform, "scale(3.24)");

/* ---- keyboard and buttons fire the same commands ---- */
press("m");
advance(3000);
assert.strictEqual(ro("roNs"), "0420", "M key = move");
byId("btn-stop").dispatch("click", {});
assert.ok(!documentStub.body.classList.contains("moving"));
press("z");
advance(3000);
assert.strictEqual(ro("roZm"), "0350", "Z key = zoom (150 -> 350)");
press("p");
advance(2500);
assert.ok(byId("print").classList.contains("out"), "P key = print");
press("t");
press("r");
advance(3000);
assert.ok(/^\d{4}$/.test(ro("roZm")) && /^\d{4}$/.test(ro("roNs")), "commands without errors");

/* no command writes text on the screen: only digits on the counters */
for (const id of ["roZm", "roNs", "roEw"]) {
  assert.match(ro(id), /^\d{4}$/, id + " digits only");
}

console.log("blade-runner/test.js: all assertions passed");