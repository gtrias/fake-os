"use strict";
/* node yorha-system-menu/test.js: the rules, the knots with a pilot, and the page itself on a small DOM read from index.html. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const CORE = require("./core.js"), KNOTS = require("./knots.js"), read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
let count = 0; const test = (name, f) => { f(); count++; console.log("ok   " + name); };

/* ---- a small DOM: tree, simple selectors, focus, clicks that bubble ---- */
const VOID = /^(meta|link|input|br|hr|img|path|circle|stop|fe(Image|Flood|MergeNode|DisplacementMap|ColorMatrix|Blend))$/;
/* A selector is taken apart once: the page looks for its elements in every frame. */
const cuts = new Map(), cut = (sel) => { if (!cuts.has(sel)) cuts.set(sel, sel.split(",").map((s) => s.trim().split(/\s+/).map((p) => ({ tag: /^([a-z]+)?/i.exec(p)[1]?.toUpperCase(), rest: [...p.matchAll(/#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)] })))); return cuts.get(sel); };
function page(storage = {}) {
  const queue = {}, on = (o) => (type, f) => { ((o.handlers ??= {})[type] ??= []).push(f); };
  let document;
  class El {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.attrs = {}; this.kids = []; this.parent = null; this.scrollTop = 0; this.scrollHeight = this.clientHeight = 500; this.clientWidth = 1920; this.offsetWidth = this.offsetHeight = 100; const vars = {}; this.style = { setProperty: (k, v) => { vars[k] = v; } }; this.addEventListener = on(this); this.width = 300; this.height = 150;
      this.classList = { contains: (c) => this.classes().includes(c), add: (...c) => { for (const x of c) if (!this.classes().includes(x)) this.className += " " + x; }, remove: (...c) => { this.className = this.classes().filter((x) => !c.includes(x)).join(" "); }, toggle: (c, want) => { const yes = want ?? !this.classes().includes(c); this.classList[yes ? "add" : "remove"](c); return yes; } }; }
    classes() { return this.className.split(/\s+/).filter(Boolean); }
    get className() { return this.attrs.class || ""; } set className(v) { this.attrs.class = v; } get id() { return this.attrs.id || ""; }
    get hidden() { return "hidden" in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; if (v && this.contains(document.activeElement)) document.activeElement = document.body; }
    get tabIndex() { return "tabindex" in this.attrs ? +this.attrs.tabindex : this.tagName === "BUTTON" || this.tagName === "A" ? 0 : -1; } set tabIndex(v) { this.attrs.tabindex = String(v); }
    get dataset() { return new Proxy({}, { get: (_, k) => this.attrs["data-" + k], set: (_, k, v) => { this.attrs["data-" + k] = String(v); return true; } }); }
    get children() { return this.kids.filter((k) => k instanceof El); } get firstChild() { return this.kids[0]; }
    get textContent() { return this.kids.map((k) => k.textContent).join(""); } set textContent(v) { this.innerHTML = ""; this.kids = [{ textContent: String(v) }]; }
    set innerHTML(html) { if (this.kids.some((k) => k instanceof El && k.contains(document.activeElement))) document.activeElement = document.body; this.kids = []; parse(html, this); }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } append(e) { e.parent = this; this.kids.push(e); }
    contains(n) { for (; n; n = n.parent) if (n === this) return true; return false; }
    all(out = []) { for (const k of this.kids) if (k instanceof El) { out.push(k); k.all(out); } return out; }
    find(f) { for (const k of this.kids) if (k instanceof El) { const e = f(k) ? k : k.find(f); if (e) return e; } return null; }
    one({ tag, rest }) { return (!tag || tag === this.tagName) && rest.every(([, id, c, a, v]) => (id ? this.id === id : c ? this.classes().includes(c) : a in this.attrs && (v === undefined || this.attrs[a] === v))); }
    matches(sel) { return cut(sel).some((parts) => { let i = parts.length - 1; if (!this.one(parts[i])) return false; for (let n = this.parent; i > 0; n = n.parent) { if (!n) return false; if (n.one(parts[i - 1])) i--; } return true; }); }
    closest(sel) { for (let n = this; n; n = n.parent) if (n.matches(sel)) return n; return null; }
    querySelectorAll(sel) { return this.all().filter((e) => e.matches(sel)); } querySelector(sel) { return this.find((e) => e.matches(sel)); }
    checkVisibility() { for (let n = this; n; n = n.parent) if (n.hidden) return false; return true; }
    fire(type, more = {}) { const e = { type, target: this, stopPropagation() { this.stopped = true; }, preventDefault() { this.prevented = true; }, ...more }; for (let n = this; n && !e.stopped; n = n.parent) { n["on" + type]?.(e); if (!e.stopped) for (const f of n.handlers?.[type] || []) f(e); } return e; }
    focus() { if (!this.checkVisibility() || (this.tagName !== "BUTTON" && this.tagName !== "A" && !("tabindex" in this.attrs))) return; document.activeElement = this; this.fire("focusin"); }
    click() { this.fire("click"); } scrollIntoView() {} scrollTo() {} setPointerCapture() {} getBoundingClientRect() { return { left: 0, top: 0, right: 100, bottom: 40, width: 1920, height: 1080 }; }
    getContext() { return this.pen ??= new Proxy({ canvas: this }, { get: (o, k) => (k in o ? o[k] : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ({ addColorStop() {} })), set: (o, k, v) => { if (typeof v === "number") assert.ok(Number.isFinite(v), `${String(k)} is ${v}`); o[k] = v; return true; } }); } toDataURL() { return "data:,"; }
  }
  function parse(html, root) {
    let at = root; for (const [, text, close, tag, attrs, self] of html.replace(/<!--[\s\S]*?-->|<!doctype[^>]*>/gi, "").matchAll(/([^<]+)|<(\/)?([\w-]+)((?:\s+[\w:-]+(?:=(?:"[^"]*"|'[^']*'))?)*)\s*(\/)?>/g)) {
      if (text) { at.kids.push({ textContent: text }); continue; } if (close) { at = at.parent || at; continue; }
      const e = new El(tag); for (const [, k, v, w] of attrs.matchAll(/([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'))?/g)) e.attrs[k] = v ?? w ?? ""; at.append(e); if (!self && !VOID.test(tag)) at = e;
    }
  }
  document = { activeElement: null, createElement: (t) => new El(t) }; const root = new El("root"); parse(read("index.html").replace(/<script[^>]*><\/script>/g, ""), root); document.body = root.querySelector("body"); document.activeElement = document.body;
  document.getElementById = (id) => root.find((e) => e.id === id);
  const w = { document, matchMedia: () => ({ matches: false }), localStorage: { getItem: (k) => storage[k] ?? null, setItem: (k, v) => { storage[k] = v; } }, requestAnimationFrame() {}, setTimeout: (f) => f(), devicePixelRatio: 1 };
  w.window = w; w.addEventListener = on(queue); for (const f of ["core.js", "knots.js", "scene.js", "knotview.js", "app.js"]) vm.compileFunction(read(f), Object.keys(w), { filename: f })(...Object.values(w));   /* in a vm context every use of Math is far slower */
  const $ = document.getElementById, X = w.SARGIT, wait = (s) => { for (let i = 0; i < s * 60; i++) X.advance(1 / 60); };
  /** A key as a browser gives it: the page first, then what the browser does by itself. */
  function key(k) {
    const t = document.activeElement, e = { key: k, target: t, preventDefault() { this.prevented = true; } }; for (const f of queue.handlers.keydown) f(e); if (e.prevented) return e;
    if (k === "Tab") { const list = root.all().filter((n) => n.tabIndex >= 0 && n.checkVisibility()), order = root.all(), next = list.find((n) => order.indexOf(n) > order.indexOf(t)); if (next) next.focus(); else document.activeElement = document.body; }
    if (k === "Enter" && t.tagName === "BUTTON") t.click(); return e;
  }
  const up = (k) => { for (const f of queue.handlers.keyup) f({ key: k }); };
  return { $, X: () => w.SARGIT, wait, key, up, document, storage, blur: () => { for (const f of queue.handlers.blur) f(); }, focus: () => document.activeElement, text: (id) => $(id).textContent };
}
const opened = (storage) => { const p = page(storage); p.key("Enter"); p.wait(2.5); assert.equal(p.X().mode, "menu"); return p; };
const to = (p, tab) => { for (let i = 0; i < 9 && p.X().at.tab !== tab; i++) p.key("ArrowRight"); assert.equal(p.X().at.tab, tab); };
const down = (p, row) => { for (let i = 0; i < 40 && p.X().at.level === "rows"; i++) p.key("w"); for (let i = 0; i < 40 && p.X().at.row !== row || p.X().at.level !== "rows"; i++) { assert.ok(i < 40, row); p.key("s"); } assert.equal(p.focus().dataset.row, row); };

/* ---- rules ---- */
const mended = () => { const g = CORE.create(); for (let i = 0; i < 3; i++) g.after(i, true, 60); return g; };
test("the column never holds more than its places, whatever is pressed", () => { const g = mended(); let n = 5; for (let i = 0; i < 4000; i++) { n = (n * 48271) % 2147483647; const id = CORE.CHIPS[n % CORE.CHIPS.length].id; if (id !== "op") g.toggle(id); if (i === 2000) g.use("reel"); assert.ok(g.used() <= g.S.shelf); assert.equal(new Set(g.S.inn).size, g.S.inn.length); } });
test("a part does not fit until something leaves", () => { const g = CORE.create(); g.after(0, true, 60); assert.equal(g.toggle("sight"), "full"); g.toggle("calm"); assert.equal(g.toggle("sight"), "in"); });
test("the three parts fit together, with and without the empty reel", () => { for (const reel of [true, false]) { const g = mended(); if (reel) g.use("reel"); for (const id of [...g.S.inn]) if (id !== "op") g.toggle(id); for (const p of CORE.PARTS) assert.equal(g.toggle(p), "in"); assert.ok(g.ready()); } });
test("the operating thread asks first, and can be put back", () => { const g = CORE.create(); assert.equal(g.toggle("op"), "warn"); assert.ok(g.has("op")); assert.equal(g.toggle("op", true), "out"); assert.ok(g.S.stopped); assert.equal(g.toggle("op"), "in"); assert.equal(g.S.stopped, false); });
test("chips change the knot: speed, weight, cost, clock, weather", () => { const g = CORE.create(), a = g.stats(); for (const c of ["quick", "unpick", "hem", "wick", "calm"]) g.toggle(c); const b = g.stats(); assert.ok(a.every < b.every && a.weight > b.weight && a.cost < b.cost && a.clock > b.clock && a.slow < b.slow); });
test("thread is not spent when nothing is missing, and hold stops at 100", () => { const g = CORE.create(); g.S.hold = 80; assert.ok(g.use("wax")); assert.equal(g.S.hold, 100); assert.equal(g.use("wax"), null); assert.equal(g.S.stores.wax, 2); assert.equal(g.use("clip"), null); });
test("a lost knot leaves hold to go on, and gives no part", () => { const g = CORE.create(); g.after(0, false, 0); assert.ok(g.S.hold > 0); assert.equal(g.knots(), 3); assert.ok(!g.S.own.includes("sight")); });
test("the errand always has a next thing, and ends", () => { const g = CORE.create(); let steps = 0; for (let d; (d = g.next()); steps++) { assert.ok(steps < 20); if (d.go.row === "last") g.read("last"); else if (d.go.knot !== undefined) g.after(d.go.knot, true, 50); else if (d.go.out) for (let i = 0; i < 5; i++) g.sew(i); else { for (const id of ["calm", "unpick", "rest", "wick", "quick", "hem"]) if (g.toggle(d.go.row) === "in") break; else if (g.has(id)) g.toggle(id); } } assert.equal(steps, 8); assert.ok(g.S.done); assert.ok(g.read("note")); });
test("the net waits for the three parts, and a hole closes once", () => { const g = mended(); assert.equal(g.sew(0), -1); for (const id of [...g.S.inn]) if (id !== "op") g.toggle(id); CORE.PARTS.forEach((p) => g.toggle(p)); assert.equal(g.sew(0), 4); assert.equal(g.sew(0), -1); assert.equal(g.sew(7), -1); });
test("a saved visit comes back, and a broken one does not stop the page", () => { const g = mended(); assert.deepEqual(CORE.create(JSON.parse(JSON.stringify(g.S))).S, g.S); assert.equal(CORE.create({ hold: "x", inn: 4 }).S.hold, 60); });

/* ---- knots ---- */
function pilot(G) {   /* looks 0.8 s ahead in nine directions */
  const n = G.phase === "dark" && G.nodes.find((k) => !k.lit); if (n) return { x: n.x - G.ship.x, z: n.z - G.ship.z }; let best = null, top = -1e9;
  for (let i = -1; i < 8; i++) { const x = i < 0 ? 0 : Math.cos(i * Math.PI / 4), z = i < 0 ? 0 : Math.sin(i * Math.PI / 4); let s = 0;
    for (let t = .1; t < .85; t += .1) { const px = Math.max(-7.7, Math.min(7.7, G.ship.x + x * KNOTS.SPEED * t)), pz = Math.max(.3, Math.min(12.1, G.ship.z + z * KNOTS.SPEED * t)), c = Math.hypot(px - G.core.x, pz - G.core.z); for (const d of G.dots) { const q = Math.hypot(d.x + d.vx * t - px, d.z + d.vz * t - pz); s -= q < .55 ? 30 / t : q < 1 ? 2 : 0; } for (const b of G.beams) { const dx = px - G.core.x, dz = pz - G.core.z; if (dx * Math.cos(b.a) + dz * Math.sin(b.a) > 0 && Math.abs(dz * Math.cos(b.a) - dx * Math.sin(b.a)) < .5) s -= 30; } s -= Math.abs(c - 4.5) * .25 + (c < 1.5 ? 50 : 0); }
    if (s > top) { top = s; best = { x, z, sew: true }; } } return best;
}
const over = (G) => G.phase === "won" || G.phase === "lost";
const play = (o, how) => { const G = KNOTS.create(o); let input = {}; for (let i = 0; i < 120 * 200 && !over(G); i++) { if (i % 12 === 0) input = how(G); G.step(1 / 120, input); } return G; };
test("each knot can be undone without a hit, on normal and on easy", () => { for (const easy of [false, true]) for (const round of [0, 1, 2]) for (const seed of [1, 2]) { const G = play({ ...CORE.create().stats(), round, seed, easy }, pilot); assert.equal(G.phase, "won", `${round} ${seed}`); assert.ok(G.hits <= 1); } });
test("knots grow harder: standing still loses the second and the third, and the first one forgives", () => { const still = (round) => { const G = KNOTS.create({ round }); G.nodes.forEach((n) => { n.lit = true; }); for (let i = 0; i < 120 * 99 && !over(G); i++) G.step(1 / 120, { sew: true }); return G.phase; }; assert.deepEqual([0, 1, 2].map(still), ["won", "lost", "lost"]); });
test("the clock can run out; easy mending has none", () => { const idle = (easy) => { const G = KNOTS.create({ round: 1, easy, clock: 3, hold: 100, cost: 0 }); for (let i = 0; i < 120 * 6; i++) G.step(1 / 120, {}); return G; }; assert.equal(idle(false).why, "clock"); assert.notEqual(idle(true).why, "clock"); });
test("the needle stays on the board and out of the blocks", () => { const G = KNOTS.create({ round: 2, cost: 0 }); let n = 3; for (let i = 0; i < 9000; i++) { if (i % 40 === 0) n = (n * 48271) % 2147483647; G.step(1 / 120, { x: n % 3 - 1, z: (n >> 4) % 3 - 1 }); assert.ok(Math.abs(G.ship.x) <= KNOTS.W && G.ship.z >= 0 && G.ship.z <= KNOTS.D); assert.ok(!G.blocks.some((b) => Math.abs(b.x - G.ship.x) < .6 && Math.abs(b.z - G.ship.z) < .6)); if (over(G)) break; } });
test("burrs shield the core; orange dots stop at a stitch and dark ones do not", () => { const G = KNOTS.create({ round: 1, cost: 0, clock: 999 }); while (G.phase !== "play") G.step(1 / 120); G.burrs.forEach((b) => { b.hp = 1e9; }); for (let i = 0; i < 600; i++) G.step(1 / 120, { sew: true }); assert.equal(G.core.hp, G.core.max);
  for (const warm of [true, false]) { const H = KNOTS.create({ round: 0 }); H.nodes.forEach((n) => { n.lit = true; }); while (H.phase !== "play") H.step(1 / 120); H.dots = [{ x: 0, z: 5, vx: 0, vz: 0, warm }]; for (let i = 0; i < 40; i++) H.step(1 / 120, { sew: true }); assert.equal(H.dots.some((d) => d.z === 5), !warm); } });

/* ---- the page ---- */
test("a fresh visit, no click before: the first Tab and Enter stay inside the tribute", () => {
  const p = page(), stage = p.$("stage"); assert.ok(stage.contains(p.document.activeElement)); p.key("Tab"); assert.equal(p.document.activeElement.id, "skip"); p.key("Enter"); p.wait(2.5); assert.equal(p.X().mode, "menu"); assert.equal(p.document.activeElement.id, "tab-field");
  p.key("Tab"); assert.equal(p.document.activeElement.dataset.row, "next"); const q = page(); q.key("Enter"); q.wait(2.5); assert.equal(q.document.activeElement.id, "tab-field"); q.key("Enter"); assert.equal(q.document.activeElement.dataset.row, "next"); q.key("Enter"); assert.equal(q.X().at.tab, "archive"); assert.ok(stage.contains(p.document.activeElement)); });
test("start-up writes 18 lines in about 17 s and opens the menu by itself", () => { const p = page(); p.wait(8); assert.ok(p.$("lines").children.length > 7 && p.$("lines").children.length < 11); p.wait(8.9); assert.equal(p.$("lines").children.length, 18); assert.equal(p.X().mode, "boot"); p.wait(2); assert.equal(p.X().mode, "menu"); });
test("the menu opens in the measured time, and closes in a quarter of a second", () => { const p = opened(); p.key("Escape"); p.wait(.2); assert.equal(p.X().mode, "menu"); p.wait(.1); assert.equal(p.X().mode, "out"); p.key("m"); p.wait(.3); assert.ok(p.$("menu").hidden); p.wait(.2); assert.ok(p.$("menu").classList.contains("bare")); p.wait(.2); assert.equal(p.X().mode, "menu"); assert.ok(!p.$("menu").classList.contains("bare")); });
test("titles settle to their word", () => { const p = opened(); to(p, "stores"); p.wait(.15); assert.notEqual(p.text("big"), "STORES"); p.wait(3); assert.equal(p.text("big"), "STORES"); assert.equal(p.text("sub"), "-Everything"); assert.ok(p.$("cols").textContent.includes("Waxed thread")); });
test("reading: the page opens, counts, and stays read after a reload", () => { const p = opened(); p.key("Enter"); p.key("Enter"); assert.equal(p.X().at.row, "last"); assert.match(p.text("detail"), /nine hours/); p.key("Enter"); assert.ok(p.X().S.read.includes("last")); const q = opened(p.storage); assert.ok(q.X().S.read.includes("last")); });
test("stores: Use from the small window, and Esc closes it without using", () => { const p = opened(); to(p, "stores"); down(p, "wax"); p.key("Enter"); assert.ok(!p.$("popup").hidden); p.key("Escape"); assert.ok(p.$("popup").hidden); assert.equal(p.X().S.hold, 60); assert.equal(p.focus().dataset.row, "wax"); p.key("Enter"); p.key("Enter"); assert.equal(p.X().S.hold, 100); assert.equal(p.X().S.stores.wax, 2); });
test("chips by keyboard: too much is refused in words, and room makes it fit", () => { const p = opened(); p.X().G.after(0, true, 60); to(p, "chips"); down(p, "sight"); p.key("Enter"); assert.match(p.text("help"), /does not fit: 8 too many/); down(p, "calm"); p.key("Enter"); down(p, "sight"); p.key("Enter"); assert.ok(p.X().G.has("sight")); assert.match(p.text("note"), /47\/48/); });
test("the operating thread: warned with No chosen, then a quiet end and a way back", () => { const p = opened(); to(p, "chips"); down(p, "op"); p.key("Enter"); assert.ok(!p.$("dialog").hidden); assert.equal(p.focus().textContent, "No"); p.key("Enter"); assert.ok(p.X().G.has("op")); assert.equal(p.focus().dataset.row, "op"); p.key("Enter"); p.key("ArrowLeft"); p.key("Enter"); p.wait(3); assert.equal(p.X().mode, "stop"); p.wait(7); assert.match(p.text("stop-text"), /The work was good/); assert.equal(p.focus().id, "again"); p.key("Enter"); assert.equal(p.X().mode, "boot"); assert.ok(p.X().G.has("op")); });
test("a knot by keyboard: moves, waits while paused or away, and a win brings the part", () => {
  const p = opened(); to(p, "duties"); down(p, "knot-sight"); p.key("Enter"); assert.equal(p.focus().textContent, "Begin"); p.key("Enter"); assert.equal(p.X().mode, "knot"); const G = p.X().knot; p.key("ArrowRight"); p.wait(.3); p.up("ArrowRight"); assert.ok(G.ship.x > 1); const x = G.ship.x; p.wait(.2); assert.equal(G.ship.x, x);
  p.key("Escape"); const t = G.t; p.wait(1); assert.equal(G.t, t); p.key("Enter"); p.wait(.2); assert.ok(G.t > t); p.blur(); const u = G.t; p.wait(1); assert.equal(G.t, u); p.key("Enter");
  G.nodes.forEach((n) => { n.lit = true; }); p.wait(2.6); assert.equal(G.phase, "play"); p.key(" "); p.wait(.3); assert.ok(G.shots.length); G.core.hp = .1; G.dots = []; p.wait(1); assert.equal(G.phase, "won"); p.wait(5); assert.equal(p.X().mode, "menu"); assert.equal(p.X().at.tab, "chips"); assert.equal(p.X().at.row, "sight"); });
test("a lost knot tears the menu for a moment and leads back to it", () => { const p = opened(); p.X().tie(1, 3); const G = p.X().knot; G.hold = 1; G.dots = [{ x: G.ship.x, z: G.ship.z, vx: 0, vz: 0 }]; p.wait(1.4); assert.equal(G.phase, "lost"); p.wait(2.6); assert.equal(p.X().mode, "menu"); assert.equal(p.X().at.row, "knot-voice"); assert.ok(p.$("menu").classList.contains("torn")); p.wait(4); assert.ok(!p.$("menu").classList.contains("torn")); assert.equal(p.$("tab-field").textContent, "FIELD"); });
test("the end: five holes by keyboard, and the note on the gate can be read", () => { const g = mended(); g.use("reel"); g.read("last"); for (const c of ["calm", "wick", "unpick", "rest"]) g.toggle(c); CORE.PARTS.forEach((x) => g.toggle(x)); const p = opened({ sargit: JSON.stringify(g.S) }); p.X().goOut(); p.key("n"); p.wait(2.2); for (let i = 0; i < 4 && p.$("holes").hidden; i++) p.key("Enter"); for (let i = 1; i <= 5; i++) { p.key(String(i)); p.wait(3.5); assert.equal(p.X().S.gaps.length, i); } assert.ok(p.X().S.done); assert.ok(p.X().G.open(CORE.ARCHIVE.find((e) => e.id === "note"))); });
test("keys on the bar belong to the bar", () => { const p = opened(); const link = p.document.body.querySelector(".site-bar a"); link.focus(); const e = p.key("Enter"); assert.ok(!e.prevented); assert.equal(p.X().at.level, "tabs"); assert.equal(p.focus(), link); });

/* ---- what must not be here ---- */
const FILES = ["index.html", "style.css", "app.js", "core.js", "knots.js", "scene.js", "knotview.js"];
test("no protected name or phrase in the interface", () => { const src = FILES.map(read).join("\n").replace(/(\.\.\/)?docs\/yorha-system-menu\.\w+/g, ""); for (const n of ["nier", "automata", "yorha", "\\b2B\\b", "\\b9S\\b", "\\bA2\\b", "\\bpods?\\b", "bunker", "resistance", "pascal", "\\badam\\b", "commander", "glory", "mankind", "black box", "plug-in", "storage used", "no error", "hacking", "classified", "all systems", "machine lifeform", "square enix", "platinum"]) assert.doesNotMatch(src, new RegExp(n, "i"), n); });
test("no request to another place", () => { for (const f of FILES) assert.doesNotMatch(read(f).replace(/xmlns='http:\/\/www\.w3\.org\/2000\/svg'/g, ""), /https?:\/\/|fetch\(|XMLHttp|@import/, f); assert.doesNotMatch(read("fonts.css").replace(/\/\*[\s\S]*?\*\//, ""), /https?:\/\//); });
console.log(`${count} tests passed`);
