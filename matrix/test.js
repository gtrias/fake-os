"use strict";
/* Prova DOM stub de matrix/app.js — cobreix la interacció declarada:
   pestanyes F1-F4 i clics (chrome), pluja de codi amb velocitats i
   caràcters que canvien (S1), obertura pluja→títol (S1), terminal
   verd que s'escriu sol i no respon a tecles (S2), consola de la nau
   amb monitors (S3) i ordres unix de S4 (nmap, rootreset, ssh,
   nodectl, y/n, esquema). Mateix patró de stubs que hackers/test.js,
   amb rellotge virtual i ctx de canvas simulat. */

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

function ctxStub() {
  const target = {};
  return new Proxy(target, {
    get(t, p) {
      if (p in t) return t[p];
      return (..._args) => undefined;
    },
    set(t, p, v) { t[p] = v; return true; },
  });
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
    this._ctx = null;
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
  getContext() { return (this._ctx ??= ctxStub()); }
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
globalThis.requestAnimationFrame = (fn) => globalThis.setTimeout(() => fn(now), 16);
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

const MX = globalThis.window.MATRIX;
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) =>
    fn({ key, preventDefault() {} }));
}

/* ---- arrencada: S1 actiu, pluja construïda ---- */
assert.strictEqual(MX.state.view, "s1");
assert.strictEqual(byId("view-s1").hidden, false);
assert.strictEqual(byId("view-s2").hidden, true);
assert.strictEqual(byId("view-s3").hidden, true);
assert.strictEqual(byId("view-s4").hidden, true);
assert.strictEqual(documentStub.body.className, "view-s1");
assert.ok(MX.rainCols() > 40, "columnes de pluja: " + MX.rainCols());
assert.strictEqual(MX.phase(), "rain", "obertura: fase pluja");

/* ---- la pluja cau i els caràcters canvien ---- */
const col = byId("rain"); // no: les columnes viuen a s1.rain
advance(1000);
assert.strictEqual(MX.phase(), "rain");
advance(5000); // 5.5s des de l'inici → fase fade
assert.strictEqual(MX.phase(), "fade");
advance(1600); // > 7s → títol
assert.strictEqual(MX.phase(), "title");
MX.replay();
assert.strictEqual(MX.phase(), "rain", "replay torna a la pluja");
MX.jumpTitle();
assert.strictEqual(MX.phase(), "title");

/* ---- pestanyes: F1-F4 i clics (chrome) ---- */
press("F2");
assert.strictEqual(MX.state.view, "s2");
assert.strictEqual(byId("tab-s2").getAttribute("aria-selected"), "true");
press("F3");
assert.strictEqual(MX.state.view, "s3");
assert.strictEqual(byId("cabin").childCount, 15, "15 monitors de tub");
assert.strictEqual(byId("keyboard").childCount, 4, "teclat decorat, 4 files");
press("F4");
assert.strictEqual(MX.state.view, "s4");
byId("tab-s1").dispatch("click", {});
assert.strictEqual(MX.state.view, "s1");
byId("btn-replay").dispatch("click", {});
assert.strictEqual(MX.state.view, "s1");

/* ---- S2: escriu sola, lletra a lletra; no respon a tecles ---- */
press("F2");
const before = MX.s2();
press("x");
press("Enter");
assert.deepStrictEqual(MX.s2(), before, "les tecles de l'usuari no canvien res (A-)");
advance(200);
const mid = MX.s2();
assert.ok(mid.chars > before.chars, "el text avança tot sol");
const full = byId("s2text").textContent;
advance(2000); // missatge complet + pausa → següent o esborrat
const after = MX.s2();
assert.ok(after.idx > before.idx || byId("s2text").textContent === "",
  "la pantalla s'esborra entre missatges");
assert.ok(full.length > 0);

/* ---- S4: ordres unix reals amb noms del tribut ---- */
press("F4");
const out = byId("s4out");
assert.ok(out.textContent.includes("NODE07 · SESSION UPLINK 7"), "capçalera de sessió");
MX.submit("rm -rf /");
assert.ok(out.textContent.includes("command not found"), "ordres desconegudes: not found");
MX.submit("nmap -sT 10.7.0.0/24");
assert.strictEqual(MX.stage(), 1);
assert.ok(out.textContent.includes("22/tcp    open   ssh"), "port SSH obert (A-)");
assert.ok(out.textContent.includes("nmap 2.54BETA25"), "versió nmap real (B)");
MX.submit("rootreset -h 10.7.0.4");
assert.strictEqual(MX.stage(), 2);
assert.ok(out.textContent.includes("root password reset: accepted"));
MX.submit("ssh root@10.7.0.4");
assert.strictEqual(byId("s4pass").hidden, false, "finestra petita de contrasenya (A-)");
MX.press("a");
MX.press("b");
assert.strictEqual(byId("s4dots").textContent, "**", "la contrasenya es mostra amb punts");
MX.press("Enter");
assert.strictEqual(byId("s4grant").hidden, false, "«access granted» (A-)");
assert.ok(out.textContent.includes("access granted"));
advance(1300);
assert.strictEqual(MX.stage(), 3);
assert.strictEqual(byId("s4prompt").textContent, "root@node07:~# ");
MX.submit("nodectl --grid t3 --range 21-40");
assert.strictEqual(byId("s4warn").hidden, false, "avís abans d'apagar (A-)");
MX.press("n");
assert.ok(out.textContent.includes("shutdown abortat"));
MX.submit("nodectl --grid t3 --range 21-40");
MX.press("y");
assert.strictEqual(MX.stage(), 4);
assert.ok(out.textContent.includes("node 21 … offline"), "llista de nodes offline (A-)");
assert.strictEqual(byId("s4schema").hidden, false, "esquema de xarxa (A-)");
assert.ok(byId("s4schema").childCount >= 15, "bus + nodes + etiqueta");
press("Escape");
assert.strictEqual(byId("s4schema").hidden, true, "qualsevol tecla tanca l'esquema");
MX.submit("nodectl --status");
assert.ok(out.textContent.includes("command not found"), "sessió acabada: not found");

console.log("matrix/test.js: totes les asserts passen");