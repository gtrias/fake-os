"use strict";
/* DOM-stub test for wopr/app.js — covers the interaction the page
   declares: the full S1 sequence (logon error, help, games list, Joshua
   conversation, side choice with the dimmed line, first-strike screen),
   the S2 script + live counters + ZERO cut to S3, the S3 phases (boards,
   strategies, final message, counters), the F1/F2/F3 navigation hooks,
   and the rule that nothing inside the glass listens to the mouse.
   Run: node wopr/test.js
   No jsdom on purpose: the repo is static, client-side only, with no
   build step; app.js only needs getElementById + classList + textContent
   + timers, so a minimal stub keeps the test dependency-free. */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

class ClassList {
  constructor(el) { this.el = el; this.set = new Set(); }
  add(...c) { c.forEach((x) => this.set.add(x)); }
  remove(...c) { c.forEach((x) => this.set.delete(x)); }
  contains(c) { return this.set.has(c); }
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
    this._text = null;
    this._className = "";
    this.classList = new ClassList(this);
    this.scrollTop = 0;
    this.scrollHeight = 100;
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
function runTimers(n) {
  for (let i = 0; i < n && timers.length; i++) {
    const t = timers.shift();
    t.fn();
  }
}
function flush(rounds = 20000) { runTimers(rounds); }
function assertDrained(where) {
  assert.strictEqual(timers.length, 0, `timer queue drained after ${where}`);
}
function tick(n) { for (let k = 0; k < n; k++) intervals.forEach((t) => t.fn()); }

globalThis.document = documentStub;
globalThis.window = windowStub;

const here = __dirname;
const appSrc = fs.readFileSync(path.join(here, "app.js"), "utf8");
vm.runInThisContext(appSrc, { filename: "app.js" });

const WOPR = globalThis.window.WOPR || globalThis.WOPR;
function press(key) {
  (windowStub.listeners.keydown || []).forEach((fn) =>
    fn({ key, preventDefault() {} }));
}
function type(line) { for (const ch of line) press(ch); }
function outputText(term) {
  return byId(term).children.map((c) => c.textContent).join("\n");
}
function hasLine(term, re) {
  return byId(term).children.some((c) => re.test(c.textContent));
}
/* runs timers until a predicate holds on the S1 output (mid-typing probes) */
function flushUntil(re, max = 500) {
  for (let i = 0; i < max && timers.length; i++) {
    timers.shift().fn();
    if (re.test(outputText("s1Output"))) return true;
  }
  return false;
}

/* ---- boot: S1 logon error, then empty screen + prompt ---- */
assert.strictEqual(WOPR.view, "s1");
assert.strictEqual(documentStub.body.className, "view-s1");
/* mid-typing the misspelled logon error must appear verbatim */
assert.ok(flushUntil(/--CONNECTION TERMINATED--/), "terminate message verbatim");
const midBoot = outputText("s1Output");
assert.match(midBoot, /LOGON: 000001/);
assert.match(midBoot, /INDENTIFICATION NOT RECOGNIZED BY SYSTEM/);
assert.match(midBoot, /--CONNECTION TERMINATED--/);
flush(); /* finish: screen cleared, prompt waiting */
assertDrained("boot");
assert.strictEqual(WOPR.s1Stage, "logon");
assert.strictEqual(byId("s1Output").children.length, 1);

/* ---- help / help games / list games ---- */
type("Help"); press("Enter"); flush(); assertDrained("help");
assert.ok(hasLine("s1Output", /HELP NOT AVAILABLE/), "HELP NOT AVAILABLE");
type("List Games"); press("Enter"); flush(); assertDrained("list games");
assert.ok(hasLine("s1Output", /FALKEN'S MAZE/), "games list first line");
assert.ok(hasLine("s1Output", /GLOBAL THERMONUCLEAR WAR/), "games list last line");
/* unknown input: no response, prompt returns */
type("xyzzy"); press("Enter"); flush(); assertDrained("unknown input");
assert.strictEqual(WOPR.s1Stage, "logon");

/* ---- Joshua: boot block + conversation ---- */
type("Joshua"); press("Enter"); flush(); assertDrained("joshua");
assert.ok(hasLine("s1Output", /CPU AUTH RV-345-AX8/), "boot block");
assert.ok(hasLine("s1Output", /GREETINGS PROFESSOR FALKEN\./), "greetings");
assert.strictEqual(WOPR.s1Stage, "conv");
for (let i = 0; i < 6; i++) { press("Enter"); flush(); }
assertDrained("conversation");
assert.strictEqual(WOPR.s1Stage, "side");
assert.ok(hasLine("s1Output", /WHICH SIDE DO YOU WANT\?/), "side question");
assert.ok(byId("s1Output").children.some((c) => c.className === "sides"),
  "dashed vector contours block");

/* ---- side choice: the chosen line dims, then first strike ---- */
type("2"); press("Enter");
const soviet = byId("s1Output").children.find((c) => /^  2\./.test(c.textContent));
assert.ok(soviet && soviet.classList.contains("dim"), "chosen line dims (A-)");
flush(); assertDrained("side choice");
assert.strictEqual(WOPR.s1Stage, "strike");
assert.ok(hasLine("s1Output", /AWAITING FIRST STRIKE COMMAND/), "first strike");
assert.ok(byId("s1Output").children.some((c) => c.className.includes("rule-thick")),
  "thick horizontal rule");
type("Las Vegas"); press("Enter"); flush(); assertDrained("strike");
assert.ok(hasLine("s1Output", /Las Vegas/), "target echoed as typed");

/* ---- S2: green terminal, counters, ZERO ---- */
press("F2");
assert.strictEqual(WOPR.view, "s2");
flush(); assertDrained("s2 start");
assert.ok(hasLine("s2Output", /GREETINGS PROFESSOR FALKEN\./), "S2 greetings");
tick(3);
assert.match(byId("s2Elapsed").textContent, /45 HRS 34 MIN 11 SEC/);
assert.match(byId("s2Remaining").textContent, /27 HRS 58 MIN 23 SEC/);
for (let i = 0; i < 4; i++) { press("Enter"); flush(); }
assertDrained("s2 script");
const tbl = byId("s2Output").children.find((c) => c.className === "tbl");
assert.ok(tbl, "kill ratio table appended");
assert.match(tbl.textContent, /MILITARY SUBS/);
assert.match(tbl.textContent, /72 MILLION/);
assert.match(tbl.textContent, /POPULATION DEATHS/);
/* wrong word at the ZERO prompt: no response */
type("nope"); press("Enter"); flush(); assertDrained("s2 wrong word");
assert.strictEqual(WOPR.view, "s2");
type("ZERO"); press("Enter");
assert.strictEqual(WOPR.view, "s3", "ZERO cuts to the big screens");

/* ---- S3: counters, strategies, boards, final message ---- */
assert.strictEqual(byId("s3Counters").children.length, 6, "six orange counters");
assert.strictEqual(byId("s3Strat").children.length, 1 + WOPR.STRATEGIES.length,
  "strategy header + rows");
assert.ok(byId("s3Strat").children.every((c, i) => i === 0 || /NONE$/.test(c.textContent)),
  "every strategy ends in NONE");
assert.ok(byId("s3Board").children.length >= 1, "tic tac toe board drawn");
flush(); assertDrained("s3");
const fin = byId("s3Final").textContent;
assert.match(fin, /A STRANGE GAME\./);
assert.match(fin, /THE ONLY WINNING MOVE IS/);
assert.match(fin, /NOT TO PLAY\./);
assert.match(fin, /HOW ABOUT A NICE GAME OF CHESS\?/);

/* ---- S3 keyboard is inert (film shows no input there) ---- */
const viewBefore = WOPR.view;
press("x"); press("Enter");
assert.strictEqual(WOPR.view, viewBefore);

/* ---- navigation + decorative rule ---- */
press("F1");
assert.strictEqual(WOPR.view, "s1");
for (const v of ["view-s1", "view-s2", "view-s3"]) {
  assert.deepStrictEqual(byId(v).listeners.click ?? [], [],
    `${v} must not listen to the mouse`);
}
for (const t of ["tab-s1", "tab-s2", "tab-s3"]) {
  assert.ok(byId(t).listeners.click.length === 1, `${t} is collection chrome`);
}
const clickListeners = (appSrc.match(/addEventListener\("click"/g) || []).length;
assert.strictEqual(clickListeners, 3, "only the three tabs listen to clicks");

console.log("wopr/test.js: all assertions passed");