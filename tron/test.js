"use strict";
/* DOM-stub test for tron/app.js — cobreix la interacció declarada:
   navegació de pestanyes i F1-F4, teclat als terminals S2 (eshell:
   ls/ps|grep/whoami/uname/kill) i S4 (whoami/uname/login/ps/kill/
   history/laserd), compte enrere mm:ss:cc i barra de S3. Mateix patró
   de stubs que alien/test.js: sense dependències. */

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

/* capture timers instead of running them */
let intervals = [];
let seq = 1;
globalThis.setInterval = (fn) => { const id = seq++; intervals.push({ id, fn }); return id; };
globalThis.clearInterval = (id) => { intervals = intervals.filter((t) => t.id !== id); };
function tick(n) { for (let k = 0; k < n; k++) intervals.forEach((t) => t.fn()); }

globalThis.document = documentStub;
globalThis.window = windowStub;

const appSrc = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
vm.runInThisContext(appSrc, { filename: "app.js" });

const TRON = globalThis.window.TRON || globalThis.TRON;
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) =>
    fn({ key, preventDefault() {} }));
}
function type(line) { for (const ch of line) press(ch); }
function enter() { press("Enter"); }
function logText(id) {
  return byId(id).children.map((c) => c.textContent).join("\n");
}

/* ---- arrencada: S1 ---- */
assert.strictEqual(TRON.view, "s1");
assert.strictEqual(documentStub.body.className, "view-s1");
assert.strictEqual(byId("s1Indicators").children.length, TRON.INDICATORS.length,
  "one indicator row per entry");
assert.strictEqual(TRON.countdown, "04:00:00", "mm:ss:cc format, provisional start");
tick(1);
assert.strictEqual(TRON.countdown, "03:59:99", "centiseconds tick down");
TRON.setCountdown(5);
tick(6);
assert.strictEqual(TRON.countdown, "00:00:00", "clamped at zero");
/* el teclat no fa res a S1 (la sala és pantalla, no terminal) */
type("HOLA");
enter();
assert.strictEqual(TRON.view, "s1");
assert.strictEqual(byId("s2Log").children.length, 0, "S2 log untouched from S1");

/* ---- navegació F2: taula de llum ---- */
press("F2");
assert.strictEqual(TRON.view, "s2");
assert.strictEqual(documentStub.body.className, "view-s2");
assert.strictEqual(byId("s2Thumbs").children.length, 12, "thumbnail grid");
assert.strictEqual(byId("s2Keyboard").children.length, 4, "four keyboard rows");
const keyCount = byId("s2Keyboard").children.reduce((n, r) => n + r.children.length, 0);
assert.strictEqual(keyCount, 47, "QWERTY outlined keys");
/* sessió pre-ompluda (A-): dispositius, prompt amb camí i #, ps|grep */
const seed = logText("s2Log");
assert.match(seed, /\/home\/quinn # ls \/dev/);
assert.match(seed, /\/dev\/pts\/0/);
assert.match(seed, /ps -ef \| grep OS12/);
assert.match(seed, /os12d --stack=light-table/);

/* teclat actiu a S2 */
TRON.run2("clear");
assert.strictEqual(byId("s2Log").children.length, 0, "clear empties the eshell log");
type("whoami"); enter();
assert.strictEqual(byId("s2Log").children.at(-1).textContent, "quinn");
type("uname -a"); enter();
assert.match(byId("s2Log").children.at(-1).textContent, /ENCOM Linux/);
TRON.run2("clear");
type("ps -ef | grep os12"); enter();
assert.strictEqual(byId("s2Log").children.length, 2, "echo + one filtered line");
assert.match(byId("s2Log").children[1].textContent, /os12d --stack=light-table/);
type("ls"); enter();
assert.match(byId("s2Log").children.at(-1).textContent, /\/dev\/grid0/);
type("kill 9999"); enter();
assert.strictEqual(byId("s2Log").children.at(-1).textContent, "kill: no such process");
type("kill 4211"); enter();
assert.strictEqual(byId("s2Log").children.at(-1).textContent, "killed 4211");
type("bogus"); enter();
assert.match(byId("s2Log").children.at(-1).textContent, /comanda desconeguda/);

/* ---- F3: tauleta i mòbil ---- */
press("F3");
assert.strictEqual(TRON.view, "s3");
assert.strictEqual(byId("s3Bar").style.width, "0%", "upload bar starts empty");
tick(5);
assert.strictEqual(byId("s3Bar").style.width, "10%", "upload bar progresses");
assert.match(byId("s3Remain").textContent, /^00:\d{2}:\d{2}$/, "time remaining");
/* teclat mort fora dels terminals */
type("IGNORED"); enter();
assert.strictEqual(TRON.view, "s3");

/* ---- F4: oficina amagada (provisional, font C) ---- */
press("F4");
assert.strictEqual(TRON.view, "s4");
assert.strictEqual(documentStub.body.className, "view-s4");
const s4seed = logText("s4Log");
assert.match(s4seed, /SolarOS 4\.0\.1/);
assert.match(s4seed, /quinn@arcade \$\s*$/);
type("whoami"); enter();
assert.strictEqual(byId("s4Log").children.at(-1).textContent, "quinn");
type("uname -a"); enter();
assert.match(byId("s4Log").children.at(-1).textContent, /SolarOS 4\.0\.1/);
type("login root"); enter();
assert.strictEqual(byId("s4Log").children.at(-1).textContent, "Login incorrect.");
type("login quinn"); enter();
assert.strictEqual(byId("s4Prompt").textContent, "quinn@arcade #",
  "prompt $ -> # after backdoor login");
TRON.run4("clear");
assert.strictEqual(byId("s4Log").children.length, 0);
type("history"); enter();
assert.strictEqual(byId("s4Log").children.length, 16, "echo + 15 history lines (C)");
assert.match(byId("s4Log").children.at(-1).textContent, /\/usr\/sbin\/laserd -beam/);
TRON.run4("laserd -beam");
assert.strictEqual(byId("s4Log").children.at(-1).textContent, "laserd: beam ONLINE");
type("ps"); enter();
assert.match(logText("s4Log"), /laserd/);
type("kill 4390"); enter();
assert.strictEqual(byId("s4Log").children.at(-1).textContent, "killed 4390");
type("kill 12345"); enter();
assert.strictEqual(byId("s4Log").children.at(-1).textContent, "kill: no such process");
/* panells laterals top/iostat monoespaiats (C) */
assert.match(byId("s4Top").textContent, /CPU .* MEM/);
assert.match(byId("s4Iostat").textContent, /device\s+await\s+util/);

/* ---- pestanyes de tornada ---- */
byId("tab-s1").dispatch("click", {});
assert.strictEqual(TRON.view, "s1");
byId("tab-s4").dispatch("click", {});
assert.strictEqual(TRON.view, "s4");
press("F1");
assert.strictEqual(TRON.view, "s1");

/* el ratolí no respon: només les quatre pestanyes escolten clicks */
const clickListeners = (appSrc.match(/addEventListener\("click"/g) || []).length;
assert.strictEqual(clickListeners, 4, "only the four tabs listen to clicks");

console.log("tron/test.js: all assertions passed");