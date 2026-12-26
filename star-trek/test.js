"use strict";
/* Prova DOM stub de star-trek/app.js — cobreix la interacció declarada:
   navegació per pestanyes F1-F4 i clics (chrome), tocs a la consola
   plana i a la taula (A-), pitets provisionals amb commutador, i
   construcció dels panells murals i de l'esquema. */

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

globalThis.document = documentStub;
globalThis.window = windowStub;

const appSrc = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
vm.runInThisContext(appSrc, { filename: "app.js" });

const LY = globalThis.window.LYRA;
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) =>
    fn({ key, preventDefault() {} }));
}


assert.strictEqual(LY.state.view, "v1");
assert.strictEqual(byId("view-v1").hidden, false);
assert.strictEqual(byId("view-v2").hidden, true);
assert.strictEqual(byId("view-v3").hidden, true);
assert.strictEqual(byId("view-v4").hidden, true);
assert.strictEqual(documentStub.body.className, "view-v1");
const btns = LY.buttons();
assert.ok(btns.length >= 16, "botons de la consola: " + btns.length);
assert.strictEqual(byId("console").childCount, 4, "4 grups separats per barres");

/* ---- toc a la consola: pitet + estat + llum (torna a apagar) ---- */
const b0 = btns[0];
b0.dispatch("click", {});
assert.strictEqual(LY.status(), "toc: " + b0.getAttribute("data-label"), "l'estat diu quin bloc s'ha tocat");
assert.strictEqual(LY.touched, 1);
assert.strictEqual(LY.beepAttempts, 1, "pitet curt en tocar (I)");
assert.ok(b0.classList.contains("lit"), "el bloc s'il·lumina en tocar");
b0.dispatch("click", {});
assert.ok(!b0.classList.contains("lit"), "el segon toc apaga la llum");
assert.strictEqual(LY.touched, 2);

/* ---- commutador de so: sense pitets ---- */
byId("soundToggle").dispatch("change", { target: { checked: false } });
const attemptsBefore = LY.beepAttempts;
btns[1].dispatch("click", {});
assert.strictEqual(LY.beepAttempts, attemptsBefore, "so desactivat: cap pitet");

/* ---- pestanyes: F1-F4 i clics (chrome) ---- */
press("F2");
assert.strictEqual(LY.state.view, "v2");
assert.strictEqual(byId("tab-v2").getAttribute("aria-selected"), "true");
assert.strictEqual(byId("view-v2").hidden, false);
const w = LY.wall();
assert.strictEqual(w.cols, 10, "columnes de barres arrodonides (A-)");
assert.ok(w.segs > 40, "segments: " + w.segs);
assert.strictEqual(w.digits.length, 4, "files de xifres petites (A-)");
assert.strictEqual(w.corners, 4, "finestres petites a les cantonades (A-)");
assert.strictEqual(byId("wall").childCount, 8, "2 marcs + columnes + xifres + 4 cantonades");
press("F3");
assert.strictEqual(LY.state.view, "v3");
assert.strictEqual(LY.schemaLabels().length, 6, "etiquetes petites de l'esquema");
assert.strictEqual(byId("schema").childCount, 1, "un svg amb el tall lateral");
press("F4");
assert.strictEqual(LY.state.view, "v4");
assert.strictEqual(LY.charts, 3, "gràfics il·luminats (A-)");
const htable = byId("htable");
assert.strictEqual(htable.childCount, 4, "3 gràfics + panell de situació");
const chart0 = htable.children[0];
const scanBefore = LY.scan;
chart0.dispatch("click", {});
assert.strictEqual(LY.scan, scanBefore + 1, "el toc de la taula advanceix l'escaneig");
assert.strictEqual(htable.children[3].children[1].textContent,
  "escan " + String(LY.scan).padStart(3, "0"), "lectura del panell lateral");
byId("tab-v1").dispatch("click", {});
assert.strictEqual(LY.state.view, "v1", "clic a la pestanya (chrome)");
press("F4");
assert.strictEqual(LY.state.view, "v4");
press("F1");
assert.strictEqual(LY.state.view, "v1");
assert.strictEqual(byId("tab-v1").getAttribute("aria-selected"), "true");

console.log("star-trek/test.js: totes les asserts passen");