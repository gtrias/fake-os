"use strict";
/* Prova DOM stub de minority-report/app.js — cobreix la interacció
   declarada: navegació per pestanyes F1-F3 i clics (chrome), deriva dels
   fragments a profunditats diferents, gestos del vidre (mà oberta atura,
   agafar i arrossegar, escombrada que aparta, roda que amplia i gir de
   canell que gira) i el panell de dades. */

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
    return byId(id); /* esquelet de l'HTML real: per defecte, element d'esquelet */
  },
  createElement: (tag) => { const e = new El(tag); allEls.push(e); return e; },
  createTextNode: (data) => ({ nodeType: 3, data: String(data), parentNode: null }),
};

const windowStub = { listeners: {} };
windowStub.addEventListener = (type, fn) => {
  (windowStub.listeners[type] ??= []).push(fn);
};
windowStub.matchMedia = () => ({ matches: false, addEventListener() {} });
windowStub.requestAnimationFrame = () => 0; /* el bucle no corre: VIDRE.step el mou */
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

/* ---- estat inicial i v1 (pantalla de visió) ---- */
assert.strictEqual(VIDRE.state.view, "v1");
assert.strictEqual(documentStub.body.className, "view-v1");
assert.strictEqual(byId("view-v1").hidden, false);
assert.strictEqual(byId("view-v2").hidden, true);
assert.strictEqual(byId("view-v3").hidden, true);

const zSet = new Set(VIDRE.frags("v1").map((f) => f.z));
assert.deepStrictEqual([...zSet].sort(), [0, 1, 2], "fragments a tres profunditats (A-)");
assert.strictEqual(VIDRE.frags("v1").length, 6);
assert.ok(VIDRE.strip("v1").includes("VISIÓ 12-B"), "franja de xifres a la vora de dalt (A-)");
assert.ok(VIDRE.strip("v1").includes("18:47:22"), "rellotge de la visió (I, provisional)");

/* ---- deriva: els fragments suren ---- */
const x0 = VIDRE.frag("v1", "f-street").x;
VIDRE.step(1000);
assert.notStrictEqual(VIDRE.frag("v1", "f-street").x, x0, "els fragments es mouen (A-)");

/* ---- v2 (gestos): es construeixen els fragments ---- */
press("F2");
assert.strictEqual(VIDRE.state.view, "v2");
assert.strictEqual(documentStub.body.className, "view-v2");
assert.strictEqual(byId("view-v2").hidden, false);
assert.strictEqual(VIDRE.frags("v2").length, 6);

/* ---- mà oberta (clic): atura i reprèn ---- */
ptr("pointerdown", 1, 640, 480);
ptr("pointerup", 1, 640, 480);
assert.strictEqual(VIDRE.state.paused, true, "clic = mà oberta atura (A-)");
assert.ok(VIDRE.strip("v2").includes("ATURAT"), "estat a la franja");
const xp = VIDRE.frag("v2", "f-street").x;
VIDRE.step(400);
assert.strictEqual(VIDRE.frag("v2", "f-street").x, xp, "aturat: no deriva");
ptr("pointerdown", 1, 640, 480);
ptr("pointerup", 1, 640, 480);
assert.strictEqual(VIDRE.state.paused, false);

/* ---- agafar i arrossegar: mou el fragment ---- */
let fr = VIDRE.frag("v2", "f-street");
let cx = (fr.x + fr.w / 2) * 1280;
let cy = (fr.y + fr.h / 2) * 960;
ptr("pointerdown", 1, cx, cy);
for (let i = 1; i <= 4; i++) ptr("pointermove", 1, cx + i * 30, cy + i * 15);
ptr("pointermove", 1, cx + 122, cy + 61);
ptr("pointerup", 1, cx + 122, cy + 61);
fr = VIDRE.frag("v2", "f-street");
assert.strictEqual(fr.state, "drift", "llestura solta: torna a la deriva");
assert.ok(fr.x > 0.24, "arrossegar mou el fragment (A-): " + fr.x);

/* ---- roda: ampliar ---- */
const s0 = VIDRE.frag("v2", "f-street").scale;
glass.dispatch("wheel", { clientX: cx + 122, clientY: cy + 61, deltaY: -240, preventDefault() {} });
assert.ok(VIDRE.frag("v2", "f-street").scale > s0, "roda = ampliar (A-)");

/* ---- gir de canell amb dos dits: girar ---- */
fr = VIDRE.frag("v2", "f-figure");
cx = (fr.x + fr.w / 2) * 1280;
cy = (fr.y + fr.h / 2) * 960;
ptr("pointerdown", 1, cx, cy);
ptr("pointerdown", 2, cx + 160, cy);
ptr("pointermove", 2, cx + 160, cy + 140);
ptr("pointerup", 2, cx + 160, cy + 140);
ptr("pointerup", 1, cx, cy);
fr = VIDRE.frag("v2", "f-figure");
assert.ok(fr.rot > 40, "gir de canell = girar (A-): " + fr.rot);
assert.ok(fr.scale > 1.1, "pinça = ampliar (A-): " + fr.scale);

/* ---- escombrada ràpida: apartar el fragment ---- */
fr = VIDRE.frag("v2", "f-list");
cx = (fr.x + fr.w / 2) * 1280;
cy = (fr.y + fr.h / 2) * 960;
ptr("pointerdown", 1, cx, cy);
ptr("pointermove", 1, cx + 300, cy);
ptr("pointerup", 1, cx + 300, cy);
assert.strictEqual(VIDRE.frag("v2", "f-list").state, "flung", "escombrada = apartar (A-)");
VIDRE.step(1200);
assert.strictEqual(VIDRE.frag("v2", "f-list"), null, "el fragment apartat surt de la pantalla");
assert.strictEqual(VIDRE.frags("v2").length, 5);

/* ---- v3 (panell de dades) ---- */
press("F3");
assert.strictEqual(VIDRE.state.view, "v3");
assert.strictEqual(byId("view-v3").hidden, false);
const panel = VIDRE.panel();
assert.strictEqual(panel.rows, 10, "llista de cerca completa (A-)");
assert.strictEqual(panel.cards, 4, "fitxes de persones (A-)");
assert.strictEqual(panel.ticks, 7, "regle de coordenades a sota (A-)");
assert.strictEqual(panel.rooms, 4, "plànol de casa (A-)");

/* ---- pestanyes per clic (chrome) ---- */
byId("tab-v1").dispatch("click", {});
assert.strictEqual(VIDRE.state.view, "v1");
assert.strictEqual(byId("tab-v1").getAttribute("aria-selected"), "true");
assert.strictEqual(byId("tab-v3").getAttribute("aria-selected"), "false");
press("F2");
assert.strictEqual(VIDRE.state.view, "v2");
VIDRE.halt();

console.log("minority-report/test.js: totes les asserts passen");