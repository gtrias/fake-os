"use strict";
/* DOM stub test for minority-report/app.js — covers the declared
   interaction: F1-F3 tab and click navigation (chrome), drift of the
   fragments at different depths, glass gestures (open hand stops,
   grab and drag, sweep pushes away, wheel zooms and wrist turn
   rotates) and the data panel. */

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
    this.clientWidth = 1280;
    this.clientHeight = 960;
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
  get childCount() { return this.children.length; }
  get id() { return this.attrs.id; }
  set id(v) { this.attrs.id = String(v); }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight };
  }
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

const allEls = [];
const documentStub = {
  body: new El("body"),
  getElementById: (id) => {
    if (ids.has(id)) return ids.get(id);
    const hit = allEls.find((e) => e.attrs.id === id);
    if (hit) ids.set(id, hit);
    return byId(id); /* skeleton of the real HTML: by default, skeleton element */
  },
  createElement: (tag) => { const e = new El(tag); allEls.push(e); return e; },
  createTextNode: (data) => ({ nodeType: 3, data: String(data), parentNode: null }),
};

const windowStub = { listeners: {} };
windowStub.addEventListener = (type, fn) => {
  (windowStub.listeners[type] ??= []).push(fn);
};
windowStub.matchMedia = () => ({ matches: false, addEventListener() {} });
windowStub.requestAnimationFrame = () => 0; /* the loop does not run: VIDRE.step moves it */
windowStub.cancelAnimationFrame = () => {};

globalThis.document = documentStub;
globalThis.window = windowStub;

const appSrc = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
vm.runInThisContext(appSrc, { filename: "app.js" });

const VIDRE = globalThis.window.VIDRE;
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) => fn({ key }));
}
const glass = byId("glass-v2");
const ptr = (type, id, x, y) => glass.dispatch(type, { pointerId: id, clientX: x, clientY: y });

/* ---- initial state and v1 (vision screen) ---- */
assert.strictEqual(VIDRE.state.view, "v1");
assert.strictEqual(documentStub.body.className, "view-v1");
assert.strictEqual(byId("view-v1").hidden, false);
assert.strictEqual(byId("view-v2").hidden, true);
assert.strictEqual(byId("view-v3").hidden, true);

const zSet = new Set(VIDRE.frags("v1").map((f) => f.z));
assert.deepStrictEqual([...zSet].sort(), [0, 1, 2], "fragments at three depths (A-)");
assert.strictEqual(VIDRE.frags("v1").length, 6);
assert.ok(VIDRE.strip("v1").includes("VISION 12-B"), "digit strip at the top edge (A-)");
assert.ok(VIDRE.strip("v1").includes("18:47:22"), "vision clock (I, provisional)");

/* ---- drift: the fragments float ---- */
const x0 = VIDRE.frag("v1", "f-street").x;
VIDRE.step(1000);
assert.notStrictEqual(VIDRE.frag("v1", "f-street").x, x0, "the fragments move (A-)");

/* ---- v2 (gestures): the fragments are built ---- */
press("F2");
assert.strictEqual(VIDRE.state.view, "v2");
assert.strictEqual(documentStub.body.className, "view-v2");
assert.strictEqual(byId("view-v2").hidden, false);
assert.strictEqual(VIDRE.frags("v2").length, 6);

/* ---- open hand (click): stops and resumes ---- */
ptr("pointerdown", 1, 640, 480);
ptr("pointerup", 1, 640, 480);
assert.strictEqual(VIDRE.state.paused, true, "click = open hand stops (A-)");
assert.ok(VIDRE.strip("v2").includes("PAUSED"), "status in the strip");
const xp = VIDRE.frag("v2", "f-street").x;
VIDRE.step(400);
assert.strictEqual(VIDRE.frag("v2", "f-street").x, xp, "paused: no drift");
ptr("pointerdown", 1, 640, 480);
ptr("pointerup", 1, 640, 480);
assert.strictEqual(VIDRE.state.paused, false);

/* ---- grab and drag: moves the fragment ---- */
let fr = VIDRE.frag("v2", "f-street");
let cx = (fr.x + fr.w / 2) * 1280;
let cy = (fr.y + fr.h / 2) * 960;
ptr("pointerdown", 1, cx, cy);
for (let i = 1; i <= 4; i++) ptr("pointermove", 1, cx + i * 30, cy + i * 15);
ptr("pointermove", 1, cx + 122, cy + 61);
ptr("pointerup", 1, cx + 122, cy + 61);
fr = VIDRE.frag("v2", "f-street");
assert.strictEqual(fr.state, "drift", "released: back to drift");
assert.ok(fr.x > 0.24, "drag moves the fragment (A-): " + fr.x);

/* ---- wheel: zoom ---- */
const s0 = VIDRE.frag("v2", "f-street").scale;
glass.dispatch("wheel", { clientX: cx + 122, clientY: cy + 61, deltaY: -240, preventDefault() {} });
assert.ok(VIDRE.frag("v2", "f-street").scale > s0, "wheel = zoom (A-)");

/* ---- wrist turn with two fingers: rotate ---- */
fr = VIDRE.frag("v2", "f-figure");
cx = (fr.x + fr.w / 2) * 1280;
cy = (fr.y + fr.h / 2) * 960;
ptr("pointerdown", 1, cx, cy);
ptr("pointerdown", 2, cx + 160, cy);
ptr("pointermove", 2, cx + 160, cy + 140);
ptr("pointerup", 2, cx + 160, cy + 140);
ptr("pointerup", 1, cx, cy);
fr = VIDRE.frag("v2", "f-figure");
assert.ok(fr.rot > 40, "wrist turn = rotate (A-): " + fr.rot);
assert.ok(fr.scale > 1.1, "pinch = zoom (A-): " + fr.scale);

/* ---- fast sweep: push the fragment away ---- */
fr = VIDRE.frag("v2", "f-list");
cx = (fr.x + fr.w / 2) * 1280;
cy = (fr.y + fr.h / 2) * 960;
ptr("pointerdown", 1, cx, cy);
ptr("pointermove", 1, cx + 300, cy);
ptr("pointerup", 1, cx + 300, cy);
assert.strictEqual(VIDRE.frag("v2", "f-list").state, "flung", "sweep = push away (A-)");
VIDRE.step(1200);
assert.strictEqual(VIDRE.frag("v2", "f-list"), null, "the pushed-away fragment leaves the screen");
assert.strictEqual(VIDRE.frags("v2").length, 5);

/* ---- v3 (data panel) ---- */
press("F3");
assert.strictEqual(VIDRE.state.view, "v3");
assert.strictEqual(byId("view-v3").hidden, false);
const panel = VIDRE.panel();
assert.strictEqual(panel.rows, 10, "full search list (A-)");
assert.strictEqual(panel.cards, 4, "people cards (A-)");
assert.strictEqual(panel.ticks, 7, "coordinate rule below (A-)");
assert.strictEqual(panel.rooms, 4, "house plan (A-)");

/* ---- tabs by click (chrome) ---- */
byId("tab-v1").dispatch("click", {});
assert.strictEqual(VIDRE.state.view, "v1");
assert.strictEqual(byId("tab-v1").getAttribute("aria-selected"), "true");
assert.strictEqual(byId("tab-v3").getAttribute("aria-selected"), "false");
press("F2");
assert.strictEqual(VIDRE.state.view, "v2");
VIDRE.halt();

console.log("minority-report/test.js: all assertions passed");