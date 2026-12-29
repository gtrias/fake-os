"use strict";
/* node avenue5-bridge/test.js — the page on a small stand-in of the browser, with its own clock. No Chrome, no waits: the real visits are in capture.js. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), html = read("index.html"), FILES = [...html.matchAll(/<script src="([\w.]+)"/g)].map((m) => m[1]), CODE = FILES.map((f) => new vm.Script(read(f), { filename: f }));
const VOID = new Set(["br", "link", "meta", "input", "img"]);

function boot({ reduced = true, seed = 7 } = {}) {
  let active = null, painted = 0; const heard = {}, frames = [];
  const paint = new Proxy({}, { get: (o, k) => (k in o ? o[k] : /Gradient$/.test(k) ? () => ({ addColorStop(s, col) { assert.ok(s >= 0 && s <= 1, `a colour stop at ${s}`); assert.doesNotMatch(String(col), /NaN|undefined/); } }) : k === "getImageData" ? () => ({ data: new Uint8ClampedArray(16) }) : (...a) => { painted++; for (const v of a) if (typeof v === "number") assert.ok(Number.isFinite(v), `${k}(${a})`); if (k === "arc") assert.ok(a[2] >= 0, `a circle of ${a[2]}`); }), set: (o, k, v) => { assert.ok(v !== undefined && !(typeof v === "string" && /undefined|NaN/.test(v)), `${k} = ${v}`); o[k] = v; return true; } });
  class El {
    constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.on = {}; this.style = {}; this.words = ""; const e = this; this.dataset = new Proxy({}, { get: (_, k) => e.attrs[`data-${k}`], set: (_, k, v) => { e.attrs[`data-${k}`] = String(v); return true; } }); this.classList = { toggle: (n, on) => { e.attrs.class = on ? n : ""; } }; }
    get id() { return this.attrs.id || ""; } set className(v) { this.attrs.class = v; } get className() { return this.attrs.class || ""; }
    get textContent() { return this.words + this.children.map((c) => c.textContent).join(""); } set textContent(v) { this.children = []; this.words = v; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; }
    insertBefore(c, at) { c.remove(true); const i = at ? this.children.indexOf(at) : this.children.length; this.children.splice(i, 0, c); c.parent = this; }
    remove(moving) { if (!this.parent) return; const l = this.parent.children; l.splice(l.indexOf(this), 1); this.parent = null; if (!moving && active === this) active = null; }
    all() { return this.children.flatMap((c) => [c, ...c.all()]); } closest(s) { for (let p = this; p; p = p.parent) if (s === ".site-bar" ? p.className.includes("site-bar") : p.tag === s) return p; return null; }
    addEventListener(t, f) { (this.on[t] ||= []).push(f); } fire(t, e = {}) { for (const f of this.on[t] || []) f({ target: this, preventDefault() {}, ...e }); } click() { this.fire("click"); } focus() { const old = active; if (old === this) return; active = this; old?.fire("blur"); this.fire("focus"); }
    getContext() { return paint; } getBoundingClientRect() { return { left: 0, top: 0, width: 1568, height: 882 }; } get clientWidth() { return 1568; } get clientHeight() { return 882; }
  }
  const body = new El("body"), stack = [body], text = html.slice(html.indexOf("<nav"), html.indexOf("<noscript>"));
  for (const [, close, tag, rest, words] of text.matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)) { const top = stack.at(-1); if (words !== undefined) { if (words.trim()) { const t = new El("#text"); t.words = words; t.parent = top; top.children.push(t); } } else if (close) stack.pop(); else { const e = new El(tag); for (const [, k, v] of rest.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) e.attrs[k] = v ?? ""; e.parent = top; top.children.push(e); if (!VOID.has(tag)) stack.push(e); } }
  const document = { body, getElementById: (id) => body.all().find((e) => e.id === id), createElement: (t) => new El(t), addEventListener: (t, f) => (heard[t] ||= []).push(f), get activeElement() { return active || body; } };
  const box = { document, console, performance: { now: () => 0 }, requestAnimationFrame: (f) => frames.push(f), cancelAnimationFrame() { frames.length = 0; }, Uint8Array, Math: Object.create(Math, { random: { value: () => .5 } }) }; box.window = { devicePixelRatio: 1, innerWidth: 1568, innerHeight: 1000, matchMedia: () => ({ matches: reduced }), addEventListener() {} };
  vm.createContext(box); for (const s of CODE) s.runInContext(box); const L = box.window.LUSTRE; const first = document.activeElement; L.hold(); if (seed) L.fresh(seed);
  const $ = (id) => body.all().find((e) => e.dataset.key === id) || document.getElementById(id);
  const p = {
    L, S: L.S, get P() { return L.P; }, R: L.RULES, get: (n) => vm.runInContext(n, box), first, document, body, frames, $, get focus() { return document.activeElement.dataset?.key || document.activeElement.id || document.activeElement.tag; }, say: () => $("say").textContent, next: () => $("next").textContent, painted: () => painted,
    key(k, more = {}) { let stop = false; const target = document.activeElement; for (const f of heard.keydown) f({ key: k, target, preventDefault() { stop = true; }, ...more }); if (!stop && k === "Enter" && target.tag === "button") target.click(); assert.notEqual(document.activeElement, body, `the focus is lost after ${k}`); return p; },
    tab() { const l = body.all().filter((e) => e.tag === "button" || e.tag === "a"); (l[l.indexOf(document.activeElement) + 1] || l[0]).focus(); return p; },
    on(id) { const e = $(id); assert.ok(e, `there is a button ${id}`); e.focus(); return p.key("Enter"); }, wait(ms) { L.step(ms); assert.notEqual(document.activeElement, body, "the focus is lost while waiting"); return p; },
  };
  return p;
}
const tests = [], test = (name, fn) => tests.push([name, fn]);
/* From the start to the lost sensor, as the page suggests it. */
const toLost = (p) => { p.key("Enter").on("guests").on("toast").wait(1500); p.key("d"); if (p.P.err > 0) p.key("ArrowLeft"); for (let i = 0; i < 3; i++) p.key("ArrowUp"); return p.on("burn").wait(4000); };

test("a fresh visit: the first Tab and the first Enter act in the tribute, never on the bar", () => {
  const p = boot({ seed: 0 }); assert.equal(p.first, p.document.activeElement); assert.equal(p.focus, "start"); assert.equal(p.document.activeElement.closest(".site-bar"), null);
  p.tab(); assert.equal(p.document.activeElement.closest(".site-bar"), null); assert.equal(p.document.activeElement.closest("section").id, "desk");
  const q = boot({ seed: 0 }); q.key("Enter"); assert.equal(q.P.phase, "flying"); assert.equal(q.focus, "ringer"); assert.equal(q.document.activeElement.closest(".site-bar"), null); assert.equal(q.$("sound").getAttribute("aria-pressed"), "false");
});

test("a whole flight by keyboard, following what the page says", () => {
  const p = boot(); assert.match(p.next(), /Take the bridge/); p.key("Enter"); assert.match(p.next(), /Bulletin/); p.on("guests"); assert.equal(p.focus, "guests"); p.on("toast"); assert.equal(p.$("cover").textContent, "composing"); p.wait(1500); assert.match(p.$("cover").textContent, /^toast, 26 s|^toast, 25 s/); assert.match(p.next(), /real deck/);
  p.key("d"); assert.equal(p.S.deck, "real"); assert.equal(p.body.dataset.deck, "real"); assert.notEqual(p.focus, "body"); const from = p.P.err; assert.match(p.next(), from > 0 ? /burn to port/ : /burn to starboard/); if (from > 0) p.key("ArrowLeft"); p.key("ArrowUp").key("ArrowUp").key("ArrowUp"); assert.equal(p.P.len, 9); p.on("burn"); assert.ok(p.P.burn); p.wait(4000);
  assert.equal(Math.abs(p.P.err), Math.abs(from) - 54); assert.equal(p.P.sensor, "lost"); assert.equal(p.P.shaken, 0); assert.equal(p.S.at.real, "warning"); assert.equal(p.$("course").textContent, "no reading"); assert.equal(p.focus, "scan", "the focus goes from Burn to the next action");
  p.on("close"); assert.match(p.say(), /It opens/); assert.ok(!p.S.dialog); p.wait(800); assert.ok(p.S.dialog, "the warning comes back"); p.on("scan"); assert.equal(p.S.at.real, "scan"); assert.match(p.next(), /Go up/);
  p.key("d"); const calm = p.P.calm; p.on("saturn").on("planet").on("bell"); assert.ok(p.P.calm > calm); p.wait(14000); assert.equal(p.P.sensor, "found"); assert.match(p.next(), /real deck/); p.on("guests").on("waltz").wait(1500); p.key("d").on("scan"); assert.equal(p.P.sensor, "ok"); assert.equal(p.S.at.real, "trace"); assert.notEqual(p.focus, "body");
  if (p.P.phase === "flying") { const n = Math.round(Math.abs(p.P.err) / 6); while (p.P.len > Math.max(1, n)) p.key("ArrowDown"); p.key("5").wait(800); }
  assert.equal(p.P.phase, "won"); assert.ok(Math.abs(p.P.err) <= p.R.NEAR); assert.match(p.say(), /On course/); assert.match(p.say(), /Nobody noticed/); assert.equal(p.focus, "again"); p.key("Enter"); assert.equal(p.P.phase, "ready"); assert.equal(p.focus, "start");
});

test("the show deck does nothing useful: no button of it moves the ship", () => {
  const p = boot(); p.key("Enter"); const err = p.P.err; let n = 0; for (const [id, s] of Object.entries(p.get("SHOW").SCENES)) { p.L.go("show", id); for (const [a] of s.acts) { p.on(a); n++; if (!(a in p.R.COVERS)) assert.ok(p.say().length > 8, a); } } assert.ok(n >= 35); assert.equal(p.P.err, err); assert.ok(!p.P.burn); assert.equal(p.P.calm, 100);
});

test("a splendid thing is worth less each time; an unannounced burn costs the soup", () => {
  const p = boot(); p.key("Enter"); const gain = []; for (let i = 0; i < 5; i++) { const c = p.P.calm; p.on("bell"); gain.push(p.P.calm - c); } assert.deepEqual(gain, [8, 4, 2, 1, 1]); assert.match(p.say(), /seen it before/);
  const c = p.P.calm; p.L.go("real", "trace"); p.on("burn"); assert.equal(p.P.calm, c - p.R.SHAKE); assert.match(p.say(), /Soup/); p.on("port"); assert.equal(p.P.side, "starboard", "nothing is set while it burns"); const e = p.P.err; p.on("burn"); assert.equal(p.P.burns, 1); assert.equal(p.P.err, e);
});

test("both ways to lose: the guests find the stairs, or Titan goes by; then a new flight", () => {
  const p = boot(); p.key("Enter").key("d").wait(90000); assert.equal(p.P.phase, "lost"); assert.equal(p.P.why, "guests"); assert.match(p.say(), /found the stairs/); assert.equal(p.focus, "again");
  const q = boot(); q.key("Enter"); for (let i = 0; i < 31 && q.P.phase === "flying"; i++) { q.P.calm = 90; q.wait(10000); } assert.equal(q.P.why, "window"); assert.equal(q.$("left").textContent, "0:00"); assert.match(q.say(), /Titan went by/); q.key("Enter"); assert.equal(q.P.left, q.R.WINDOW);
});

test("limits: length 1 to 9, one bulletin at a time, a scan only when needed, keys with Ctrl left alone", () => {
  const p = boot(); p.key("Enter").key("d"); for (let i = 0; i < 12; i++) p.key("ArrowDown"); assert.equal(p.P.len, 1); assert.equal(p.$("less").getAttribute("aria-disabled"), "true"); for (let i = 0; i < 12; i++) p.key("ArrowUp"); assert.equal(p.P.len, 9); p.L.go("real", "scan"); p.on("scan"); assert.equal(p.P.sensor, "ok"); p.key("d", { ctrlKey: true }); assert.equal(p.S.deck, "real"); p.key("d"); p.L.go("show", "guests"); p.on("toast").on("waltz"); assert.equal(p.P.compose.id, "toast");
  const pause = p.P.left; p.$("hold").click(); assert.match(p.next(), /Paused/); assert.equal(p.P.left, pause); p.on("alarm"); assert.ok(!p.S.paused, "an action goes on");
});

test("three hundred flights can all be won with two burns, and the page always says the next step", () => {
  const { R } = boot(); for (let s = 0; s < 300; s++) { const P = R.make(s); assert.match(R.hint(P, "show"), /\w/); R.start(P); const go = () => { R.steer(P, P.err > 0 ? "port" : "starboard"); const want = Math.max(1, Math.min(9, Math.round(Math.abs(P.err) / 6))); R.length(P, want - P.len); R.burn(P); for (let i = 0; i < 40; i++) R.tick(P, 100, "real"); }; R.announce(P, "toast"); R.tick(P, 1400, "show"); go(); assert.equal(P.sensor, "lost"); R.scan(P); R.tick(P, R.SCAN, "show"); R.pull(P); R.announce(P, "waltz"); if (P.phase === "flying") { R.tick(P, 1400, "show"); go(); } assert.equal(P.phase, "won", `flight ${s}`); assert.equal(P.shaken, 0); }
});

test("every screen draws, in gold and as a glass table, whatever the state; every letter exists", () => {
  const p = boot({ reduced: false }), has = p.get("LETTERS").has, LET = p.get("LETTERS"); for (const n of ["text", "bend", "dotted"]) { const f = LET[n]; LET[n] = (c, s, ...a) => { for (const ch of String(s)) assert.ok(has(ch), `no letter for “${ch}” in “${s}”`); return f(c, s, ...a); }; }
  const all = () => { for (const [d, sc] of [["show", p.get("SHOW").SCENES], ["real", p.get("REAL").SCENES]]) for (const id of Object.keys(sc)) { p.L.go(d, id); const n = p.painted(); p.L.draw(); assert.ok(p.painted() > n + 100, id); } };
  all(); p.L.go("real", "trace"); p.L.go("show", "saturn"); p.$("start").focus(); toLost(p); all(); p.$("glass").click(); p.L.go("show", "saturn"); p.L.draw(); p.L.go("real", "warning"); p.on("scan").wait(14000); p.L.go("real", "scan"); p.L.draw();
  for (const s of [...Object.values(p.get("SHOW").SCENES), ...Object.values(p.get("REAL").SCENES)]) for (const [id, , [x, y, w, h]] of s.acts) assert.ok(x >= 0 && y >= 0 && x + w <= 1568 && y + h <= 882, id);
});

test("a press on the picture does the same as its button; the glass table has six keys", () => {
  const p = boot(); p.key("Enter"); const at = (x, y) => p.$("screen").fire("click", { clientX: x, clientY: y }); at(790, 330); assert.equal(p.P.seen.planet, 1); at(1500, 100); assert.equal(Object.keys(p.P.seen).length, 1); p.L.go("show", "guests"); at(420, 505); assert.equal(p.P.compose.id, "toast"); p.$("glass").click(); p.L.go("show", "saturn"); assert.equal(p.get("SHOW").SCENES.saturn.keys(p.S).length, 6); at(1125, 608); assert.equal(p.P.seen.ringer, 1);
});

test("less motion and pause: nothing is drawn when nothing changes; a slow picture lowers the scale at once", () => {
  const p = boot(); p.L.run(); const turn = (t) => { const f = p.frames.splice(0); for (const g of f) g(t); }; turn(16); turn(60); turn(100); let n = p.painted(); for (let t = 140; t < 2000; t += 40) turn(t); assert.equal(p.painted(), n, "still"); p.key("Enter"); turn(2040); assert.ok(p.painted() > n, "a key is drawn in the next picture");
  const q = boot({ reduced: false }); q.L.run(); const go = (t) => { for (const g of q.frames.splice(0)) g(t); }; let t0 = 16; for (let i = 0; i < 40; i++) go(t0 += 40); assert.equal(q.L.quality, 1, "quick pictures raise it"); go(t0 += 700); assert.ok(q.L.quality < 1); q.$("hold").click(); go(t0 += 60); n = q.painted(); for (let i = 0; i < 30; i++) go(t0 += 40); assert.equal(q.painted(), n, "paused");
});

test("no name, person or sign of the series", () => {
  const p = boot(), words = [p.body.textContent, ...FILES.map(read), html].join("\n").replace(/\.\.\/docs\/[\w-]+\.html/g, "").replace(/avenue5-bridge/g, "");
  for (const w of [/avenue/i, /judd/i, /\bHBO\b/i, /\bA5\b/, /AS-OBS/, /corridor/i, /passengers update/i, /star trace/i, /gravity sensor/i, /sewage/i, /insulation/i, /flight control/i, /hydraulic/i, /g-activated/i, /iannucci/i, /territory/i]) assert.doesNotMatch(words, w);
  assert.doesNotMatch(FILES.map(read).join(""), /https?:|fetch\(|XMLHttp|import\(/);
});

let failed = 0; for (const [name, fn] of tests) try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.error(`FAIL ${name}\n${e.stack.split("\n").slice(0, 9).join("\n")}`); }
console.log(failed ? `${failed} failed` : `${tests.length} passed`); process.exitCode = failed ? 1 : 0;
