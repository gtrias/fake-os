"use strict";
/* DOM-stub test for hackers/app.js — covers the declared interaction:
   camera flight between towers (w/a/z), file navigation (arrows,
   Enter, Backspace: directory with △ opens second column, file shows
   preview), global attack (red towers, lilac/red walls),
   F1-F3 tabs and S3 panel (l/i/c: launch, infect, grow).
   Same stub pattern as blade-runner/test.js, with a virtual clock
   for setTimeout/setInterval. */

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

const HK = globalThis.window.HACKERS;
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) =>
    fn({ key, preventDefault() {} }));
}
const rowText = (list, i) => list.children[i].textContent;

/* ---- boot: S1 active, city and lists built ---- */
assert.strictEqual(HK.state.view, "s1");
assert.strictEqual(byId("view-s1").hidden, false);
assert.strictEqual(byId("view-s2").hidden, true);
assert.strictEqual(byId("view-s3").hidden, true);
assert.ok(documentStub.body.classList.contains("view-s1"));
assert.strictEqual(HK.towerCount(), 18, "18 text towers");
assert.strictEqual(byId("flabels").children.length, 6, "6 file labels");
assert.strictEqual(byId("listRoot").children.length, 4);
assert.strictEqual(rowText(byId("listRoot"), 0), "△ trash", "△ marks directory");
assert.strictEqual(rowText(byId("listRoot"), 2), "□ mineral_report");
assert.ok(byId("listRoot").children[0].classList.contains("sel"), "initial selection at row 0");
assert.ok(byId("layerNear").style.transform.includes("rotate(0.0deg)"), "camera at rest");

/* ---- flight: w forward, a turn, z zoom in (A-: movement is the interface) ---- */
press("w");
assert.strictEqual(HK.cam.z, 60);
assert.strictEqual(byId("layerNear").style.transform,
  "translate(0px, -28px) rotate(0.0deg) scale(1.000)",
  "the camera moves toward the city");
press("a");
assert.strictEqual(HK.cam.yaw, -12, "the camera turns");
assert.ok(byId("layerNear").style.transform.includes("rotate(-13.8deg)"));
press("z");
assert.strictEqual(HK.cam.zoom, 1.2);
assert.ok(byId("layerNear").style.transform.includes("scale(1.230)"),
  "zoom in: near layer scale");
press("x");
assert.strictEqual(HK.cam.zoom, 1, "zoom out returns to 1");
assert.ok(byId("layerNear").style.transform.includes("scale(1.000)"));

/* ---- Enter on directory: opens second column (C) ---- */
press("Enter");
assert.strictEqual(HK.state.depth, 1);
assert.strictEqual(byId("listChild").hidden, false);
assert.strictEqual(byId("listChild").children.length, 2);
assert.strictEqual(rowText(byId("listChild"), 0), "□ worm", "the hidden worm is there");

/* ---- Backspace: back to root ---- */
press("Backspace");
assert.strictEqual(HK.state.depth, 0);
assert.strictEqual(byId("listChild").hidden, true);

/* ---- files: the arrow moves the selection ---- */
press("ArrowDown");
assert.strictEqual(HK.state.sel, 1);
assert.ok(byId("listRoot").children[1].classList.contains("sel"));
press("Enter");
assert.strictEqual(rowText(byId("listChild"), 0), "□ wave_map");
press("Backspace");
assert.strictEqual(HK.state.depth, 0);

/* ---- Enter on file: preview with notation (C, provisional) ---- */
HK.nav.move(2);
press("Enter");
assert.strictEqual(byId("preview").hidden, false);
assert.strictEqual(byId("previewTitle").textContent, "mineral_report");
assert.ok(byId("previewBody").textContent.includes("iter 0001"));
advance(250);
assert.ok(byId("previewBody").textContent.includes("iter 0002"),
  "the preview iterates (provisional rhythm)");
press("Backspace");
assert.strictEqual(byId("preview").hidden, true, "back hides the preview");

/* ---- global attack: dark palette, red towers, lilac selection ---- */
byId("btn-attack").dispatch("click", {});
assert.strictEqual(HK.state.attack, true);
assert.ok(documentStub.body.classList.contains("attack"));
assert.strictEqual(byId("btn-attack").getAttribute("aria-pressed"), "true");
const mal = HK.towers().filter((t) => t.classList.contains("mal"));
assert.strictEqual(mal.length, 5, "red towers mark the malicious code");
byId("btn-attack").dispatch("click", {});
assert.strictEqual(HK.state.attack, false);
assert.ok(!documentStub.body.classList.contains("attack"));

/* ---- S2 tab: 20x10 grid that lights up and goes out ---- */
press("F2");
assert.strictEqual(HK.state.view, "s2");
assert.strictEqual(byId("view-s2").hidden, false);
assert.strictEqual(byId("wallGrid").children.length, 200);
const onBefore = byId("wallGrid").children.map((b) => b.classList.contains("on"));
advance(450);
const onAfter = byId("wallGrid").children.map((b) => b.classList.contains("on"));
assert.notDeepStrictEqual(onAfter, onBefore, "the blocks light up and go out (A-)");

/* ---- attack on S2: CSS changes to lilac/red (class on body) ---- */
HK.setAttack(true);
assert.ok(documentStub.body.classList.contains("attack"));
HK.setAttack(false);

/* ---- S3 tab + panel: l/i/c ---- */
press("F3");
assert.strictEqual(HK.state.view, "s3");
assert.strictEqual(byId("view-s3").hidden, false);
press("l");
assert.strictEqual(byId("s3Attack").hidden, false, "LAUNCH opens the attack");
assert.strictEqual(byId("s3Cols").children.length, 24, "columns of numbers");
advance(900);
assert.strictEqual(byId("muncher").style.left, "20%", "the character moves (provisional rhythm)");
const cols = byId("s3Cols").children;
assert.ok(cols[0].classList.contains("eaten"), "eats columns of numbers (A-)");
assert.ok(!cols[4].classList.contains("eaten"), "only eats what it has passed");
assert.ok(byId("s3Dot").classList.contains("run"), "round yellow icon crosses the data");
press("i");
assert.strictEqual(byId("s3Davinci").hidden, false, "INFECT shows the threat");
assert.strictEqual(byId("dvTiles").children.length, 12, "mosaic of faces/silhouettes");
assert.ok(byId("dvRead").textContent.includes("COURSE 041"));
assert.ok(byId("tankerSvg").classList.contains("move"), "red wire tanker moves");
press("c");
assert.strictEqual(byId("growCount").textContent, "GROW: 1");
assert.strictEqual(byId("s3Icons").style.transform, "scale(1.08)");
assert.strictEqual(byId("s3Cols").children.length, 24, "the columns rebuild taller");

/* ---- panel buttons fire the same actions ---- */
byId("btnGrow").dispatch("click", {});
assert.strictEqual(byId("growCount").textContent, "GROW: 2");
byId("btnLaunch").dispatch("click", {});
assert.strictEqual(byId("s3Attack").hidden, false);

/* ---- on S1 the panel keys do nothing ---- */
press("F1");
press("l");
press("i");
assert.strictEqual(byId("growCount").textContent, "GROW: 2", "l/i outside S3 do nothing");
assert.strictEqual(HK.state.view, "s1");

console.log("hackers/test.js: all assertions passed");