"use strict";
/* DOM-stub test for hackers/app.js — cobreix la interacció declarada:
   vol de càmera entre torres (w/a/z), navegació per fitxers (fletxes,
   Intro, Retrocés: directori amb △ obre segona columna, fitxer mostra
   previsualització), atac global (torres vermelles, murs lila/vermell),
   pestanyes F1-F3 i panell S3 (l/i/c: llança, infecta, creix).
   Mateix patró de stubs que blade-runner/test.js, amb rellotge virtual
   per a setTimeout/setInterval. */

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

const HK = globalThis.window.HACKERS;
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) =>
    fn({ key, preventDefault() {} }));
}
const rowText = (list, i) => list.children[i].textContent;

/* ---- arrencada: S1 actiu, ciutat i llistes construïdes ---- */
assert.strictEqual(HK.state.view, "s1");
assert.strictEqual(byId("view-s1").hidden, false);
assert.strictEqual(byId("view-s2").hidden, true);
assert.strictEqual(byId("view-s3").hidden, true);
assert.ok(documentStub.body.classList.contains("view-s1"));
assert.strictEqual(HK.towerCount(), 18, "18 torres de text");
assert.strictEqual(byId("flabels").children.length, 6, "6 etiquetes de fitxer");
assert.strictEqual(byId("listRoot").children.length, 4);
assert.strictEqual(rowText(byId("listRoot"), 0), "△ escombraries", "△ marca directori");
assert.strictEqual(rowText(byId("listRoot"), 2), "□ informe_mineral");
assert.ok(byId("listRoot").children[0].classList.contains("sel"), "selecció inicial a la fila 0");
assert.ok(byId("layerNear").style.transform.includes("rotate(0.0deg)"), "càmera en repòs");

/* ---- vol: w avança, a gira, z apropa (A-: moviment és la interfície) ---- */
press("w");
assert.strictEqual(HK.cam.z, 60);
assert.strictEqual(byId("layerNear").style.transform,
  "translate(0px, -28px) rotate(0.0deg) scale(1.000)",
  "la càmera avança cap a la ciutat");
press("a");
assert.strictEqual(HK.cam.yaw, -12, "la càmera gira");
assert.ok(byId("layerNear").style.transform.includes("rotate(-13.8deg)"));
press("z");
assert.strictEqual(HK.cam.zoom, 1.2);
assert.ok(byId("layerNear").style.transform.includes("scale(1.230)"),
  "apropament: escala de la capa propera");
press("x");
assert.strictEqual(HK.cam.zoom, 1, "allunya torna a 1");
assert.ok(byId("layerNear").style.transform.includes("scale(1.000)"));

/* ---- Intro sobre directori: obre segona columna (C) ---- */
press("Enter");
assert.strictEqual(HK.state.depth, 1);
assert.strictEqual(byId("listChild").hidden, false);
assert.strictEqual(byId("listChild").children.length, 2);
assert.strictEqual(rowText(byId("listChild"), 0), "□ worm", "el worm amagat hi és");

/* ---- Retrocés: torna a l'arrel ---- */
press("Backspace");
assert.strictEqual(HK.state.depth, 0);
assert.strictEqual(byId("listChild").hidden, true);

/* ---- fitxers: la fletxa mou la selecció ---- */
press("ArrowDown");
assert.strictEqual(HK.state.sel, 1);
assert.ok(byId("listRoot").children[1].classList.contains("sel"));
press("Enter");
assert.strictEqual(rowText(byId("listChild"), 0), "□ mapa_ons");
press("Backspace");
assert.strictEqual(HK.state.depth, 0);

/* ---- Intro sobre fitxer: previsualització amb notació (C, provisional) ---- */
HK.nav.move(2);
press("Enter");
assert.strictEqual(byId("preview").hidden, false);
assert.strictEqual(byId("previewTitle").textContent, "informe_mineral");
assert.ok(byId("previewBody").textContent.includes("iter 0001"));
advance(250);
assert.ok(byId("previewBody").textContent.includes("iter 0002"),
  "la previsualització itera (ritme provisional)");
press("Backspace");
assert.strictEqual(byId("preview").hidden, true, "torna amaga la previsualització");

/* ---- atac global: paleta fosca, torres vermelles, selecció lila ---- */
byId("btn-attack").dispatch("click", {});
assert.strictEqual(HK.state.attack, true);
assert.ok(documentStub.body.classList.contains("attack"));
assert.strictEqual(byId("btn-attack").getAttribute("aria-pressed"), "true");
const mal = HK.towers().filter((t) => t.classList.contains("mal"));
assert.strictEqual(mal.length, 5, "torres vermelles marquen el codi maliciós");
byId("btn-attack").dispatch("click", {});
assert.strictEqual(HK.state.attack, false);
assert.ok(!documentStub.body.classList.contains("attack"));

/* ---- pestanya S2: quadrícula de 20x10 que s'encenen i s'apaguen ---- */
press("F2");
assert.strictEqual(HK.state.view, "s2");
assert.strictEqual(byId("view-s2").hidden, false);
assert.strictEqual(byId("wallGrid").children.length, 200);
const onBefore = byId("wallGrid").children.map((b) => b.classList.contains("on"));
advance(450);
const onAfter = byId("wallGrid").children.map((b) => b.classList.contains("on"));
assert.notDeepStrictEqual(onAfter, onBefore, "els blocs s'encenen i s'apaguen (A-)");

/* ---- atac sobre S2: CSS canvia a lila/vermell (classe al body) ---- */
HK.setAttack(true);
assert.ok(documentStub.body.classList.contains("attack"));
HK.setAttack(false);

/* ---- pestanya S3 + panell: l/i/c ---- */
press("F3");
assert.strictEqual(HK.state.view, "s3");
assert.strictEqual(byId("view-s3").hidden, false);
press("l");
assert.strictEqual(byId("s3Attack").hidden, false, "LLANÇA obre l'atac");
assert.strictEqual(byId("s3Cols").children.length, 24, "columnes de números");
advance(900);
assert.strictEqual(byId("muncher").style.left, "20%", "el personatge es mou (ritme provisional)");
const cols = byId("s3Cols").children;
assert.ok(cols[0].classList.contains("eaten"), "menja columnes de números (A-)");
assert.ok(!cols[4].classList.contains("eaten"), "només menja el que ja ha passat");
assert.ok(byId("s3Dot").classList.contains("run"), "icona rodona groga travessa les dades");
press("i");
assert.strictEqual(byId("s3Davinci").hidden, false, "INFECTA mostra l'amenaça");
assert.strictEqual(byId("dvTiles").children.length, 12, "mosaic de rostres/siluetes");
assert.ok(byId("dvRead").textContent.includes("RUMB 041"));
assert.ok(byId("tankerSvg").classList.contains("move"), "petrolier de filferro es mou");
press("c");
assert.strictEqual(byId("growCount").textContent, "CREIX: 1");
assert.strictEqual(byId("s3Icons").style.transform, "scale(1.08)");
assert.strictEqual(byId("s3Cols").children.length, 24, "les columnes es reconstrueixen més altes");

/* ---- botons del panell disparen les mateixes accions ---- */
byId("btnGrow").dispatch("click", {});
assert.strictEqual(byId("growCount").textContent, "CREIX: 2");
byId("btnLaunch").dispatch("click", {});
assert.strictEqual(byId("s3Attack").hidden, false);

/* ---- a S1 les tecles de panell no fan res ---- */
press("F1");
press("l");
press("i");
assert.strictEqual(byId("growCount").textContent, "CREIX: 2", "l/i fora de S3 no fan res");
assert.strictEqual(HK.state.view, "s1");

console.log("hackers/test.js: all assertions passed");