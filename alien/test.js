"use strict";
/* DOM-stub test for alien/app.js — covers the declared interaction:
   the S1 sequence (noise → matrix → sign → indicator → question →
   answer), the keyboard only on S1, the F1-F4 navigation and the tabs,
   the S2/S3/S4 contents and the inspection hooks. Same stub pattern
   as wopr/test.js: no dependencies. */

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
    this.scrollTop = 0;
    this.scrollHeight = 100;
    this.offsetWidth = 100;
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

/* capture timers instead of running them */
let timers = [];
let intervals = [];
let seq = 1;
globalThis.setTimeout = (fn) => { const id = seq++; timers.push({ id, fn }); return id; };
globalThis.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); };
globalThis.setInterval = (fn) => { const id = seq++; intervals.push({ id, fn }); return id; };
globalThis.clearInterval = (id) => { intervals = intervals.filter((t) => t.id !== id); };
function flush(rounds = 20000) {
  for (let i = 0; i < rounds && timers.length; i++) timers.shift().fn();
}
function assertDrained(where) {
  assert.strictEqual(timers.length, 0, `timer queue drained after ${where}`);
}
function tick(n) { for (let k = 0; k < n; k++) intervals.forEach((t) => t.fn()); }

globalThis.document = documentStub;
globalThis.window = windowStub;

const appSrc = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
vm.runInThisContext(appSrc, { filename: "app.js" });

const MOTHER = globalThis.window.MOTHER || globalThis.MOTHER;
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) =>
    fn({ key, preventDefault() {} }));
}
function type(line) { for (const ch of line) press(ch); }
function logText() {
  return byId("s1Log").children.map((c) => c.textContent).join("\n");
}
function logClasses() {
  return byId("s1Log").children.map((c) => c.className);
}

/* ---- S1 boot: boot stage, noise screen visible ---- */
assert.strictEqual(MOTHER.view, "s1");
assert.strictEqual(documentStub.body.className, "view-s1");
assert.strictEqual(MOTHER.s1Stage, "boot");
assert.strictEqual(byId("s1Noise").hidden, false);
/* noise: disordered non-empty fragments in some burst */
flushUntilNoise();
function flushUntilNoise() {
  for (let i = 0; i < 10 && !byId("s1Noise").textContent; i++) timers.shift().fn();
  assert.ok(byId("s1Noise").textContent.length > 0, "noise fragments rendered");
}
/* end of the sequence: matrix → sign → indicator */
flush();
assertDrained("s1 boot");
assert.strictEqual(MOTHER.s1Stage, "ready");
assert.strictEqual(byId("s1Console").hidden, false);
assert.strictEqual(byId("s1Indicator").textContent, "INTERFACE 2037 READY FOR INQUIRY");
assert.strictEqual(byId("s1Noise").hidden, true);
assert.strictEqual(byId("s1Matrix").hidden, true);
assert.strictEqual(byId("s1Tag").hidden, true);

/* the matrix is built with name/code pairs and the line scans it */
assert.strictEqual(byId("s1MatrixCols").children.length, MOTHER.MATRIX_PAIRS.length);
assert.ok(MOTHER.MATRIX_PAIRS.every(([n]) => n.length > 0), "matrix pairs have names");
assert.ok(byId("s1MatrixScan").style.top, "scan line moved down the matrix");

/* ---- keyboard: user question, sent line underlined ---- */
/* flushUntilLog: runs timers until the log contains the pattern; then
   a full flush() lets the later reset close the turn. */
function flushUntilLog(re, max = 5000) {
  for (let i = 0; i < max && timers.length; i++) {
    timers.shift().fn();
    if (re.test(logText())) return true;
  }
  return false;
}
type("EVALUATE COURSE");
assert.strictEqual(byId("s1Typed").textContent, "EVALUATE COURSE", "typed echo uppercase");
press("Enter");
assert.strictEqual(MOTHER.s1Stage, "answer");
assert.ok(logClasses()[0].includes("sent"), "submitted line underlined");
assert.strictEqual(byId("s1Typed").textContent, "", "input cleared on submit");
assert.ok(flushUntilLog(/UNABLE TO COMPUTE THIS VALUE\./), "evaluation answer line 1");
assert.ok(flushUntilLog(/INSUFFICIENT DATA\./), "evaluation answer line 2");
assert.ok(logClasses().some((c) => c.includes("resp")), "answer lines dim class");
assert.strictEqual(byId("s1Sweep").hidden, true, "sweep bar re-hidden");
flush();
assertDrained("s1 answer");
/* the screen is erased and starts again from the indicator (A-) */
assert.strictEqual(MOTHER.s1Stage, "ready");
assert.strictEqual(byId("s1Log").children.length, 0, "screen cleared after answer");
assert.strictEqual(byId("s1Indicator").textContent, "INTERFACE 2037 READY FOR INQUIRY");

/* ---- options turn: same two-line answer ---- */
type("EVACUATION OPTIONS?");
press("Enter");
assert.ok(flushUntilLog(/INSUFFICIENT DATA\./), "options answer");
flush();
assertDrained("options");

/* ---- special order turn: long answer, two blocks, priority ---- */
type("SPECIAL ORDER");
press("Enter");
assert.ok(flushUntilLog(/PRIORITY:/), "special order answer");
const orderLines = byId("s1Log").children.map((c) => c.textContent);
assert.match(orderLines.join("\n"), /EMERGENCY SPECIAL ORDER RECEIVED\./);
assert.ok(byId("s1Log").children.some((c) => c.className === "gap"), "two blocks separated");
flush();
assertDrained("special order");

/* ---- short question: one-line answer ---- */
type("WHERE ARE WE?");
press("Enter");
assert.ok(flushUntilLog(/QUERY LOGGED\./), "short question answer");
const shortBlock = byId("s1Log").children.filter((c) => c.className.includes("resp"));
assert.strictEqual(shortBlock.length, 1, "one-line answer");
flush();
assertDrained("short question");

/* ---- ask hook (deterministic captures) ---- */
MOTHER.ask("CALCULATE ROUTE");
assert.ok(flushUntilLog(/UNABLE TO COMPUTE/), "ask hook answer");
flush();
assertDrained("ask hook");

/* ---- keyboard dead outside the ready state ---- */
MOTHER.ask("SPECIAL ORDER");
assert.strictEqual(MOTHER.s1Stage, "answer", "busy while answering");
type("IGNORED");
press("Enter");
assert.strictEqual(MOTHER.s1Stage, "answer", "keyboard inert while answering");
flush();
assertDrained("post-ask");

/* ---- navigation: F2/F3/F4 and tabs ---- */
press("F2");
assert.strictEqual(MOTHER.view, "s2");
assert.strictEqual(documentStub.body.className, "view-s2");
/* S2: table, columns and full 0/1 matrix; screens light up */
assert.ok(byId("s2Table").children.length >= 10, "S2 data table rows");
assert.strictEqual(byId("s2Cols").children.length, 5, "S2 five blue columns");
assert.match(byId("s2BinMatrix").textContent, /^[01\n]+$/, "S2 binary matrix");
flush();
assertDrained("s2 lights");
assert.ok(["s2Magenta", "s2Green", "s2Blue", "s2Bin"].every((i) => byId(i).classList.contains("on")),
  "all S2 panels lit");
/* the Mother keyboard does nothing on S2 */
type("HELLO");
press("Enter");
assert.strictEqual(MOTHER.view, "s2", "S1 keyboard inert outside S1");

press("F3");
assert.strictEqual(MOTHER.view, "s3");
assert.match(byId("s3Clock").textContent, /^\d{2}:\d{2}:\d{2}$/, "hh:mm:ss clock");
tick(3);
assert.match(byId("s3Clock").textContent, /^07:23:2[0-3]$/, "clock ticks from frame value");
assert.ok(byId("s3Dcols").children.length === 3, "three data columns");
assert.ok(byId("s3Ridge1").getAttribute("points").length > 10, "relief ridge points");
assert.ok(byId("s3MapDots").children.length > 5, "dot map populated");
assert.strictEqual(byId("s3OrbitLbl").textContent, "ORBIT INSERTION");
tick(4); /* 3+4 = 7 label ticks: 7 mod 3 = 1 → second label */
assert.strictEqual(byId("s3OrbitLbl").textContent, "APPROACH PARK ORBIT", "orbit label cycle");

press("F4");
assert.strictEqual(MOTHER.view, "s4");
assert.strictEqual(MOTHER.s4Counting, false, "starts stopped");
assert.match(MOTHER.s4Value, /^\d{5}$/, "five-digit counter");
flush();
assert.strictEqual(MOTHER.s4Counting, true, "starts counting (A-)");
assert.ok(byId("s4Screen").classList.contains("counting"), "red/orange when counting");
const before = MOTHER.s4Value;
tick(4);
assert.notStrictEqual(MOTHER.s4Value, before, "counter changes value");

/* back to S1 via tab (chrome) */
byId("tab-s1").dispatch("click", {});
assert.strictEqual(MOTHER.view, "s1");
for (const v of ["view-s1", "view-s2", "view-s3", "view-s4"]) {
  assert.ok(byId(v.replace("view-", "view-")) !== undefined);
}
const clickListeners = (appSrc.match(/addEventListener\("click"/g) || []).length;
assert.strictEqual(clickListeners, 4, "only the four tabs listen to clicks");

console.log("alien/test.js: all assertions passed");