"use strict";
/* DOM-stub test for blade-runner/app.js — cobreix la interacció declarada:
   ordres del tribut (move/zoom/stop/back/print), moviment de la creu,
   comptadors ZM/NS/EW, estat en moviment (cian) vs repòs, rectangles
   concèntrics, sortida de la còpia i teclat/botons. Mateix patró de stubs
   que tron/test.js, amb rellotge virtual per a setTimeout/setInterval. */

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

/* rellotge virtual: captura setTimeout/setInterval i els executa en ordre */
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

/* ---- arrencada: vista general en color ---- */
assert.strictEqual(ro("roZm"), "0000");
assert.strictEqual(ro("roNs"), "0500");
assert.strictEqual(ro("roEw"), "0500");
assert.ok(!documentStub.body.classList.contains("moving"), "repòs: sense cian");
assert.strictEqual(byId("crossH").style.top, "50%");
assert.strictEqual(byId("crossV").style.left, "50%");
assert.strictEqual(scaleOf(byId("feed")), 1);

/* ---- MOU: creu, comptadors NS/EW, salt; el zoom no es mou (A-) ---- */
ESPER.command("move");
advance(300);
assert.ok(documentStub.body.classList.contains("moving"), "en moviment: cian");
advance(3000);
assert.ok(!documentStub.body.classList.contains("moving"), "en repòs: torna al color");
assert.strictEqual(ro("roNs"), "0160");
assert.strictEqual(ro("roEw"), "0570");
assert.strictEqual(ro("roZm"), "0000", "desplaçament lateral no toca el zoom");
assert.strictEqual(byId("crossH").style.top, "16%");
assert.strictEqual(byId("crossV").style.left, "57%");

/* ---- AMPLIA: comptador ZM + rectangles concèntrics ---- */
ESPER.command("zoom");
advance(300);
assert.ok(byId("zoomRects").classList.contains("active"), "rectangles actius en ampliar");
assert.strictEqual(byId("zoomRects").style.left, "57%");
assert.strictEqual(byId("zoomRects").style.top, "16%");
advance(3000);
assert.strictEqual(ro("roZm"), "0050");
assert.ok(scaleOf(byId("feed")) > 1.7, "la imatge salta a l'enquadrament nou");

ESPER.command("zoom");
advance(3000);
assert.strictEqual(ro("roZm"), "0150", "segona ampliació: 50 -> 150");

/* ---- ATURA'T a mig camí: la imatge es queda on és (A-) ---- */
ESPER.command("move");
advance(200);
const frozen = { ns: ro("roNs"), ew: ro("roEw") };
ESPER.command("stop");
advance(3000);
assert.ok(!documentStub.body.classList.contains("moving"));
assert.strictEqual(ro("roNs"), frozen.ns, "comptador congelat on era");
assert.strictEqual(ro("roEw"), frozen.ew);
assert.ok(/^\d{4}$/.test(ro("roNs")) && /^\d{4}$/.test(ro("roEw")), "quatre xifres");

/* ---- ENRERE: desfà l'última operació ---- */
ESPER.command("back");
advance(3000);
assert.strictEqual(ro("roZm"), "0150", "torna a l'estat zoomejat desat");
assert.ok(Math.abs(scaleOf(byId("feed")) - 3.24) < 0.01, "1.8 * 1.8");

/* ---- IMPRIMEIX: la còpia instantània surt amb la cara ampliada ---- */
ESPER.command("print");
advance(2500);
assert.strictEqual(byId("print").hidden, false, "la còpia surt de la ranura");
assert.ok(byId("print").classList.contains("out"));
assert.ok(!documentStub.body.classList.contains("printing"));
assert.strictEqual(byId("printImg").style.transformOrigin, "57% 16%",
  "la còpia emmarca el punt actual (cara si no hi ha zoom)");
assert.strictEqual(byId("printImg").style.transform, "scale(3.24)");

/* ---- teclat i botons disparen les mateixes ordres ---- */
press("m");
advance(3000);
assert.strictEqual(ro("roNs"), "0420", "tecla M = move");
byId("btn-stop").dispatch("click", {});
assert.ok(!documentStub.body.classList.contains("moving"));
press("z");
advance(3000);
assert.strictEqual(ro("roZm"), "0350", "tecla Z = zoom (150 -> 350)");
press("p");
advance(2500);
assert.ok(byId("print").classList.contains("out"), "tecla P = imprimeix");
press("t");
press("r");
advance(3000);
assert.ok(/^\d{4}$/.test(ro("roZm")) && /^\d{4}$/.test(ro("roNs")), "ordres sense errors");

/* cap ordre escriu text a la pantalla: només xifres als comptadors */
for (const id of ["roZm", "roNs", "roEw"]) {
  assert.match(ro(id), /^\d{4}$/, id + " només xifres");
}

console.log("blade-runner/test.js: all assertions passed");