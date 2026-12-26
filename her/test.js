"use strict";
/* Prova DOM stub de her/app.js — cobreix la interacció declarada:
   navegació per pestanyes F1-F3 i clics (chrome), respir del traç
   (l'únic element animat), escala d'icones de la cantonada,
   instal·lació per veu simulada (preguntes, respostes tallades,
   tancament en cercle, esvaeix del rectangle) i xilo provisional
   amb commutador. */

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
windowStub.requestAnimationFrame = () => 0; /* el bucle no corre: HER.step el mou */

/* esquelet de l'HTML real: els subtitols viuen dins de screen-v3 */
byId("screen-v3").appendChild(byId("cap-user"));
byId("screen-v3").appendChild(byId("cap-voice"));

globalThis.document = documentStub;
globalThis.window = windowStub;

const appSrc = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
vm.runInThisContext(appSrc, { filename: "app.js" });

const HER = globalThis.window.HER;
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) => fn({ key }));
}

/* ---- estat inicial i v1 (instal·lació) ---- */
assert.strictEqual(HER.state.view, "v1");
assert.strictEqual(documentStub.body.className, "view-v1");
assert.strictEqual(byId("view-v1").hidden, false);
assert.strictEqual(byId("view-v2").hidden, true);
assert.strictEqual(byId("view-v3").hidden, true);
assert.strictEqual(byId("replay").hidden, true, "replay només a v3");
assert.strictEqual(byId("screen-v1").textContent, "", "cap text a la pantalla (A-)");
assert.strictEqual(HER.icons("v1"), 6, "escala completa a v1");
assert.ok(HER.iconsEls("v1")[0].classList.contains("red"), "la primera icona és vermella (A-)");

/* ---- respir del traç: un sol element que es mou ---- */
const d0 = HER.traceD("v1");
HER.step(300);
const d1 = HER.traceD("v1");
assert.notStrictEqual(d0, d1, "el traç es mou (respira)");
HER.step(1200);
const a0 = HER.amp("v1");
HER.step(1600);
assert.notStrictEqual(a0, HER.amp("v1"), "l'amplitud respira");
assert.ok(HER.traceD("v1").length > 100, "camí svg generat");

/* ---- v2 (repòs): quasi buida, un sol element ---- */
press("F2");
assert.strictEqual(HER.state.view, "v2");
assert.strictEqual(byId("screen-v2").childCount, 1, "només el traç: sense panell ni escala");
assert.strictEqual(byId("screen-v2").textContent, "");

/* ---- v3 (veu): s'autoarrenca la seqüència ---- */
press("F3");
assert.strictEqual(HER.state.view, "v3");
assert.strictEqual(HER.state.seq, 0);
assert.strictEqual(byId("replay").hidden, false);
assert.strictEqual(HER.caption().voice, "Hola. Abans de començar, tres preguntes curtes.");
assert.strictEqual(HER.icons("v3"), 2);

/* ---- preguntes i respostes tallades ---- */
HER.jump(1);
assert.strictEqual(HER.caption().voice, "Com d'extrovertit ets?");
HER.jump(2);
const cut2 = HER.caption().user;
const full2 = HER.script()[2].user;
assert.ok(full2.startsWith(cut2), "la resposta es mostra tallada");
assert.ok(cut2.length < full2.length, "tallada abans d'acabar (A-)");
HER.jump(3);
assert.strictEqual(HER.caption().voice, "Un moment, si us plau.", "demana que s'esperi");
assert.strictEqual(HER.caption().user, cut2, "la línia tallada queda a la pantalla");
HER.jump(4);
assert.strictEqual(HER.icons("v3"), 3, "les icones pugen una a una");
HER.jump(7);
assert.strictEqual(HER.icons("v3"), 4);
HER.jump(10);
assert.strictEqual(HER.state.morph, 1, "el traç es tanca en cercle");
assert.strictEqual(HER.icons("v3"), 5);
HER.jump(11);
assert.strictEqual(HER.state.faded, true);
assert.ok(HER.panel().classList.contains("faded"), "el rectangle s'esvaeix");
assert.ok(HER.traceEl("v3").classList.contains("faded"), "el traç s'esvaeix amb el rectangle");
assert.ok(HER.beepAttempts >= 1, "xilo al final de la càrrega (provisional)");
HER.jump(12);
assert.strictEqual(HER.caption().voice, "Gràcies per esperar. Estic aquí.");
assert.strictEqual(HER.icons("v3"), 6);
assert.strictEqual(byId("screen-v3").textContent.length > 0, true, "subtitols simulats (I)");

/* ---- commutador de so: sense xilo ---- */
byId("soundToggle").dispatch("change", { target: { checked: false } });
const before = HER.beepAttempts;
HER.jump(11);
assert.strictEqual(HER.beepAttempts, before, "so desactivat: cap xilo");

/* ---- replay ---- */
HER.replay();
assert.strictEqual(HER.state.seq, 0);
assert.strictEqual(HER.state.morph, 0);
assert.strictEqual(HER.state.faded, false);
assert.ok(!HER.panel().classList.contains("faded"));
assert.ok(!HER.traceEl("v3").classList.contains("faded"));
assert.strictEqual(HER.icons("v3"), 2);
HER.halt();

/* ---- pestanyes per clic ---- */
byId("tab-v1").dispatch("click", {});
assert.strictEqual(HER.state.view, "v1");
assert.strictEqual(byId("tab-v1").getAttribute("aria-selected"), "true");
press("F3");
assert.strictEqual(HER.state.view, "v3");
HER.halt();

console.log("her/test.js: totes les asserts passen");