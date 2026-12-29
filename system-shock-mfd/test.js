"use strict";
/* node system-shock-mfd/test.js — the page with a small stand-in for the browser: a whole visit by keyboard, the first
   keys of a fresh page, the measured places and times, less motion, sound, and the game's names staying out.
   The same visit in a real Chrome, by keyboard, mouse and touch, is in capture.js. B: published source. A-: 1994 picture. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), html = read("index.html"), FILES = ["texts.js", "art.js", "world.js", "view.js", "app.js"];
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a}, expected ${b}`);

/* ---- a page made from index.html; what holds no state is loaded once ---- */
let shared = null;
/* A selector is taken apart once: the page looks for its elements in every picture. */
const cuts = new Map(), cut = (s) => { if (!cuts.has(s)) { const m = /^([a-z]*)((?:[.#][\w-]+)*)((?:\[[^\]]+\])*)$/.exec(s); cuts.set(s, { tag: m[1], names: [...m[2].matchAll(/([.#])([\w-]+)/g)], attrs: [...m[3].matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)] }); } return cuts.get(s); };
function load({ reduced = false } = {}) {
  let document; const heard = [];
  class El {
    constructor(tag) { this.tag = tag; this.kids = []; this.up = null; this.attrs = {}; this.dataset = {}; this.on = {}; this.own = ""; this.style = { props: {}, setProperty(k, v) { this.props[k] = v; } }; const set = this.set = new Set(); this.classList = { add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) }; }
    get id() { return this.attrs.id ?? ""; } get hidden() { return "hidden" in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; }
    set className(v) { this.set.clear(); v.split(/\s+/).forEach((c) => this.set.add(c)); }
    get textContent() { return this.own + this.kids.map((k) => k.textContent).join(""); } set textContent(v) { this.own = v; this.kids = []; }
    setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; }
    append(...e) { for (const k of e) { k.up = this; this.kids.push(k); } } remove() { this.up.kids = this.up.kids.filter((k) => k !== this); this.up = null; if (document.activeElement === this) document.activeElement = document.body; }
    addEventListener(t, f) { (this.on[t] ??= []).push(f); } fire(t, ev = {}) { for (const f of this.on[t] ?? []) f({ preventDefault() {}, detail: 1, ...ev }); } click() { this.fire("click"); }
    focus() { document.activeElement = this; } blur() { document.activeElement = document.body; } get all() { return this.list([]); } list(out) { for (const k of this.kids) { out.push(k); k.list(out); } return out; }
    find(f) { for (const k of this.kids) { const e = f(k) ? k : k.find(f); if (e) return e; } return null; }
    is(s) { const m = cut(s); return (!m.tag || m.tag === this.tag) && m.names.every(([, k, v]) => (k === "." ? this.set.has(v) : this.id === v)) && m.attrs.every(([, k, v]) => { const own = k.startsWith("data-") ? this.dataset[k.slice(5)] : this.attrs[k]; return own !== undefined && (v === undefined || own === v); }); }
    querySelectorAll(s) { return this.all.filter((e) => e.is(s)); } querySelector(s) { return this.find((e) => e.is(s)); } closest(s) { for (let e = this; e; e = e.up) if (e.is(s)) return e; return null; } contains(e) { for (; e; e = e.up) if (e === this) return true; return false; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; } getContext() { return { putImageData() {}, drawImage() {} }; } setPointerCapture() {}
  }
  const root = new El("root"); let at = root;
  for (const [, close, tag, attrs] of html.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|[^<]+/g)) { if (!tag) continue; if (close) { while (at.tag !== tag) at = at.up; at = at.up; continue; } const e = new El(tag); for (const [, k, v = ""] of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) { if (k.startsWith("data-")) e.dataset[k.slice(5)] = v; else e.attrs[k] = v; if (k === "class") e.className = v; } at.append(e); if (!["meta", "link", "br"].includes(tag)) at = e; }
  document = { body: root.querySelector("body"), on: {}, addEventListener(t, f) { this.on[t] = f; }, getElementById: (id) => root.find((e) => e.id === id), querySelector: (s) => root.querySelector(s), querySelectorAll: (s) => root.querySelectorAll(s), createElement: (t) => new El(t) }; document.activeElement = document.body;
  class AudioContext { constructor() { heard.push("context"); this.currentTime = 0; } node() { const p = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }; return { frequency: p, gain: p, connect() {}, start() { heard.push("start"); }, stop() { heard.push("stop"); } }; } createOscillator() { return this.node(); } createGain() { return this.node(); } resume() {} }
  const window = { AudioContext, addEventListener() {}, requestAnimationFrame() {}, matchMedia: (q) => ({ matches: reduced && /reduced-motion/.test(q) }) }, names = { window, document, ImageData: class {} };
  Object.assign(window, shared); for (const f of shared ? FILES.slice(-1) : FILES) vm.compileFunction(read(f), Object.keys(names), { filename: f })(...Object.values(names)); /* in a vm context every use of Math is far slower */ shared ??= Object.fromEntries(["TEXTS", "ART", "WORLD", "VIEW"].map((k) => [k, window[k]]));
  const Q = window.CARLINGA, P = { Q, W: window.WORLD, A: window.ART, X: window.TEXTS, V: window.VIEW, document, heard, get G() { return Q.G; }, get ui() { return Q.ui; } };
  P.run = (s) => { for (let t = 0; t < s - 1e-9; t += 1 / 60) Q.step(1 / 60); Q.paint(); };
  P.down = (key, more = {}) => { let stopped = false; document.on.keydown({ key, preventDefault() { stopped = true; }, ...more }); if (!stopped && (key === "Enter" || key === " ") && document.activeElement.tag === "button") document.activeElement.click(); return stopped; }; P.up = (key) => document.on.keyup({ key }); P.key = (k) => { P.down(k); P.up(k); P.run(1 / 60); };
  P.button = (part, key) => document.querySelector(`[data-part="${part}"]`).querySelector(`[data-key="${key}"]`);
  P.press = (part, key) => { const b = P.button(part, key); assert.ok(b, `button ${part}/${key}`); b.click(); return b; };
  /* A walk is many short turns: it is drawn once, where it ends. A turn alone is always followed by a key, and that draws. */
  P.hold = (k, until, max = 20) => { P.down(k); for (let t = 0; t < max * 60 && !until(); t++) Q.step(1 / 60); P.up(k); return until(); };
  const turn = (a) => Math.atan2(Math.sin(a - P.G.me.a), Math.cos(a - P.G.me.a)); P.face = (a) => { P.hold(turn(a) > 0 ? "ArrowRight" : "ArrowLeft", () => Math.abs(turn(a)) < .06); };
  P.go = (x, y) => { const { me } = P.G, gone = () => Math.hypot(x - me.x, y - me.y) < .35; for (let i = 0; i < 30 && !gone(); i++) { const to = () => Math.atan2(y - me.y, x - me.x); P.face(to()); P.hold("ArrowUp", () => gone() || Math.abs(turn(to())) > .25, 6); } assert.ok(gone(), `could not walk to ${x}, ${y}; at ${me.x.toFixed(2)}, ${me.y.toFixed(2)}`); Q.paint(); };
  P.readAll = () => { for (let i = 0; i < 20 && P.G.reading; i++) P.key("Enter"); assert.equal(P.G.reading, null); };
  return P;
}
let n = 0; const test = (name, f) => { f(); n++; console.log("ok  " + name); };
const LINKS = (b, w) => [[1, -4], [2, 1], [4, 4], [8, -1]].filter(([k]) => b & k).map(([, d]) => w + d);
/* The turns that bring the current across: every tile of one of the three ways. */
function solve(P) {
  for (const way of [[4, 5, 1, 2, 6, 7], [4, 0, 1, 5, 6, 7], [4, 5, 9, 10, 6, 7]]) { const t = P.G.bus.slice(), out = []; way.forEach((c, i) => { const ends = [i ? way[i - 1] : 3, way[i + 1] ?? 8]; let k = 0; while (k < 4 && !ends.every((e) => LINKS(t[c], c).includes(e))) { t[c] = P.W.turnBits(t[c]); k++; } out.push([c, k]); }); if (out.every(([, k]) => k < 4)) return out; }
  assert.fail("no way across");
}

test("a fresh page: the focus is on the window, and the first Tab and Enter stay in the tribute", () => {
  const P = load(), { document } = P, view = document.getElementById("view"), main = document.getElementById("main");
  assert.equal(document.activeElement, view, "document.activeElement on load"); assert.ok(main.contains(view));
  const order = document.querySelector("body").all.filter((e) => !e.hidden && !e.closest("[hidden]") && (["a", "button"].includes(e.tag) || e.attrs.tabindex === "0")), next = order[order.indexOf(view) + 1];
  assert.ok(main.contains(next) && !next.closest(".site-bar"), "the next stop of Tab is inside the tribute"); assert.ok(order.findIndex((e) => e.closest(".site-bar")) < order.indexOf(view), "the bar comes before it");
  assert.equal(P.down("Tab"), false, "Tab is left to the browser"); assert.equal(P.G.reading, null); next.focus(); P.down("Enter"); assert.equal(document.activeElement, next); assert.match(P.G.line, /socket/, "Enter there acts there");
  view.focus(); assert.equal(P.down("Enter"), true); assert.equal(P.G.reading, "iria1", "and Enter on the window reads the message");
});
test("keys on the bar belong to the bar", () => { const P = load(), link = P.document.querySelector(".site-bar").querySelector("a"); link.focus(); assert.equal(P.down("Enter"), false); assert.equal(P.down("ArrowUp"), false); assert.equal(P.G.reading, null); });

test("a whole visit with the keyboard alone: lamp, bus, hatch, net, blinds, light", () => {
  const P = load(); P.Q.begin(4); const { document } = P, view = document.getElementById("view"); view.focus();
  assert.match(document.getElementById("next-text").textContent, /message/i); P.key("Enter"); assert.match(document.getElementById("said").textContent, /Iria Coll/); P.key("Enter"); P.key("Enter"); assert.equal(P.G.reading, "ombra1", "OMBRA cuts in by herself (B)"); P.readAll();
  P.go(3.6, 13); P.face(-1.57); assert.equal(P.G.goal().id, "lamp"); P.key("Enter"); assert.equal(P.G.gear.lamp, "off"); assert.equal(P.ui.left, "item", "what one takes shows on a display");
  P.go(5.3, 13.5); P.face(0); P.key("Enter"); P.run(1); P.go(8.3, 13.5); P.face(0); P.key("Enter"); P.run(1); P.go(12.5, 12.4); P.key("l"); assert.equal(P.G.gear.lamp, "on"); P.face(-1.57); P.key("Enter"); assert.equal(P.G.panel, "bus"); assert.equal(document.activeElement.dataset.key, "tile-4");
  let c = 4; for (const [to, k] of solve(P)) { while (c % 4 !== to % 4) { const d = to % 4 > c % 4 ? 1 : -1; P.key(d > 0 ? "ArrowRight" : "ArrowLeft"); c += d; } while (c !== to) { const d = to > c ? 4 : -4; P.key(d > 0 ? "ArrowDown" : "ArrowUp"); c += d; } for (let i = 0; i < k && !P.G.power; i++) P.key("Enter"); } assert.ok(P.G.power, "the current is across"); assert.equal(document.activeElement, view, "the keyboard goes back to the window");
  P.run(2); assert.equal(P.G.reading, "ombra2"); P.readAll(); assert.ok(P.G.read.has("iria2")); assert.equal(P.G.goal().id, "net");
  P.go(10.5, 13.5); P.go(7.5, 13.5); P.go(7.5, 4.5); P.face(Math.PI); P.key("Enter"); assert.match(P.G.line, /OMBRA has locked it/); P.go(7.5, 8.5); P.face(Math.PI); P.key("Enter"); P.run(1); P.go(4.2, 8.4); P.face(Math.atan2(7.5 - P.G.me.y, 3.4 - P.G.me.x)); P.key("Enter"); assert.equal(P.G.tool, "arc");
  P.go(3.5, 7.6); P.face(-1.57); P.hold("ArrowUp", () => false, 1); assert.ok(P.G.me.y > 7, "standing, the hatch is too low"); P.key("c"); assert.ok(P.hold("ArrowUp", () => P.G.me.y < 5.3)); P.key("c"); P.key("c"); P.go(2.7, 4.5); P.face(Math.PI); P.key("Enter"); assert.ok(P.G.net); assert.equal(P.G.net.limit, 150);
  /* The net, with the arrows and Space, as the picture shows it. */
  for (let i = 0; i < 60 * 150 && P.G.net && !P.G.net.over; i++) { const q = P.G.net, l = q.latches.find((v) => !v.open), k = l && l.s - q.s < 16 ? P.W.knot(l, q.t) : null, h = q.thorns.find((t) => !t.dead && t.s > q.s && t.s - q.s < 10), [u, v] = k ? [k[0] - q.u, k[1] - q.v] : h ? [h.u - q.u, h.v - q.v] : [0, 0], r = q.roll ?? 0, x = u * Math.cos(r) - v * Math.sin(r), y = u * Math.sin(r) + v * Math.cos(r); for (const [key, on] of [["ArrowRight", x > .3], ["ArrowLeft", x < -.3], ["ArrowDown", y > .3], ["ArrowUp", y < -.3]]) if (on) P.down(key); else P.up(key); if ((k || h) && Math.abs(x) < .8 && Math.abs(y) < .8) P.down(" "); P.Q.step(1 / 60); if (i % 20 === 0) P.Q.paint(); }
  for (const k of ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"]) P.up(k); assert.equal(P.G.net.over, "won"); P.run(3.2); assert.ok(P.G.released && !P.G.net); P.key("m"); assert.equal(P.G.reading, "iria3"); P.readAll();
  P.go(5.3, 4.5); P.face(0); P.key("Enter"); P.run(1); P.go(8.2, 5.5); P.face(0); P.key("Enter"); P.run(1); P.G.tenders.forEach((t) => { t.asleep = true; }); P.go(21.2, 5.5); P.face(0); P.key("Enter"); assert.equal(P.G.panel, "blinds");
  for (let i = 0; i < 40 && !P.G.done; i++) { P.button("left", "blind-" + P.G.blinds.findIndex((b) => b < 4)).focus(); P.key("Enter"); } assert.ok(P.G.done); P.run(5); assert.equal(P.G.light, 1); assert.equal(P.G.reading, "iria4"); P.readAll(); assert.ok(P.G.read.has("ombra3")); assert.equal(document.getElementById("again").hidden, false); assert.match(document.getElementById("next-text").textContent, /Your time: \d+:\d\d/);
  document.getElementById("again").click(); assert.equal(P.G.done, false); assert.equal(document.activeElement, view);
});
test("every bus can be solved, none starts solved", () => { const P = load(); for (let s = 1; s < 60; s++) { P.Q.begin(s); assert.equal(P.W.busLit(P.G.bus).done, false); P.G.panel = "bus"; for (const [c, k] of solve(P)) for (let i = 0; i < k; i++) P.G.turnTile(c); assert.ok(P.G.power, "bus " + s); } });

test("places of the screen, in its 320 x 200 [B, A-]", () => {
  const { A } = load(), box = ({ x, y, w, h }) => [x, y, w, h]; assert.deepEqual([...box(A.AT.bio)], [5, 1, 131, 16]); assert.deepEqual([...box(A.AT.view)], [28, 24, 268, 108]);
  for (const [k, x] of [["left", 8], ["right", 237]]) assert.deepEqual([...box(A.AT[k])], [x, 139, 74, 58]); assert.equal(A.AT.fn.ys.length, 5); assert.equal(A.AT.icons.ys.length, 5); assert.equal(A.AT.bars.n, 23); assert.equal(A.AT.tabs.xs.length, 4);
  assert.equal(A.viewSpan(24), null); assert.deepEqual([...A.viewSpan(28)], [63, 292]); assert.deepEqual([...A.viewSpan(125)], [42, 296]); assert.equal(A.viewSpan(132), null);
});
test("colours of the 1994 picture, and three colours in the bars [A-]", () => {
  const P = load(), { A } = P, at = (x, y) => P.Q.pic.d[y * 2 * 640 + x * 2]; P.G.health = 100; P.G.energy = 30; P.Q.paint(); const row = Array.from({ length: 118 }, (_, i) => at(188 + i, 2)), low = Array.from({ length: 118 }, (_, i) => at(188 + i, 13)); assert.equal(A.C.red, A.hex("#eb232b")); assert.equal(row.indexOf(A.C.red), 0); assert.equal(row.indexOf(A.C.orange), 40); assert.equal(row.indexOf(A.C.leaf), 80); assert.ok(!low.includes(A.C.orange), "a low bar is red");
  assert.equal(at(1, 142), A.C.blue4, "the button of the shown function is blue"); assert.equal(at(1, 153), A.C.key);
});
test("the heart beats every 1.73 s at rest and every 0.32 s when tired [B]", () => {
  const P = load(); P.G.read.add("iria1"); near(P.G.beat(), 485 / 280, .01, "at rest"); P.G.tired = 1; near(P.G.beat(), 90 / 280, .01, "tired"); P.G.tired = 0; const heart = P.Q.trace.find((l) => l.id === "heart"); assert.equal(heart.tones.length, 6); const from = heart.head; P.run(2.8); near((heart.head - from + 262) % 131 % 130, 0, 2, "one sweep in 2.8 s [M]"); assert.ok(heart.y.some((y) => y < 3) && heart.y.some((y) => y > 12));
});
test("OMBRA's face takes a display, stays still, and goes when the display changes [B]", () => {
  const P = load(); P.G.power = true; P.G.read.add("iria1"); Object.assign(P.G.me, { x: 12.5, y: 13 }); P.run(9.2); assert.equal(P.G.face?.side, "right"); const shot = () => Array.from(P.Q.pic.d.subarray(0)).filter((_, i) => i % 640 >= 474 && i % 640 < 622 && i / 640 >= 300 && i / 640 < 360).join(), a = shot(); P.run(.5); assert.equal(shot(), a, "a still picture"); P.key("8"); assert.equal(P.G.face, null); assert.equal(P.ui.right, "map");
});
test("the net has a clock that gets shorter, never under 90 s [B], and late means out", () => {
  const P = load(); P.G.power = true; const limits = []; for (let i = 0; i < 4; i++) { P.G.dive(); limits.push(P.G.net.limit); P.G.net.left = .01; P.run(.1); assert.equal(P.G.net.over, "late"); P.run(1.6); assert.equal(P.G.net, null); P.G.health = 100; } assert.deepEqual(limits, [150, 120, 90, 90]); assert.equal(P.G.released, false); P.G.dive(); P.key("Escape"); assert.equal(P.G.net, null, "Esc leaves"); assert.equal(P.G.health, 100, "and costs nothing");
});
test("a hit brings static, at least a tenth [B]; whoever falls wakes in the berth", () => {
  const P = load(); P.G.read.add("iria1"); P.G.hurt(1); near(P.G.staticD, .1, 1e-9, "density"); P.G.hurt(20); near(P.G.staticD, .5, 1e-9, "density"); P.Q.paint(); P.G.gear.shield = "on"; const h = P.G.health; P.G.hurt(20); near(h - P.G.health, 7, .01, "with the shield"); P.G.hurt(999); P.Q.paint(); P.run(3); assert.equal(P.G.falls, 1); assert.equal(P.G.room(), "berth"); assert.equal(P.G.health, 60);
});
test("tenders: they see, sting, follow a flare, and sleep after two hits of the arc", () => {
  const P = load(), { G } = P; G.read.add("iria1"); G.power = true; G.bag.arc = G.bag.flare = 1; G.tool = "arc"; Object.assign(G.me, { x: 15.5, y: 5, a: -1.57 }); P.run(4); assert.ok(G.health < 100); assert.equal(P.ui.right, "aim", "the target shows by itself"); G.health = 100; G.use("flare"); P.run(1); assert.equal(G.tenders[0].see, false); G.flare = null;
  Object.assign(G.tenders[0], { x: 15.5, y: 3 }); for (let i = 0; i < 2; i++) { assert.ok(G.strike(), "hit " + i); P.run(.5); } assert.ok(G.tenders[0].asleep);
});
test("buttons: functions, pages, icons, posture, map, wide view", () => {
  const P = load(); P.press("fnL", "leftmap"); assert.equal(P.ui.left, "map"); assert.equal(P.button("fnL", "leftmap").attrs["aria-pressed"], "true"); P.press("mid", "tab-hardware"); assert.equal(P.ui.page, "hardware"); P.press("icons", "reader"); assert.equal(P.G.reading, "iria1"); P.press("mid", "more"); assert.equal(P.ui.leaf, 1); P.key("Escape"); P.readAll();
  P.press("top", "pose"); assert.equal(P.G.me.pose, "crouch"); P.press("right", "Whole map-right"); assert.ok(P.ui.plan); const t = P.G.clock; P.run(1); assert.equal(P.G.clock, t, "the whole map stops the time [B]"); P.key("Escape"); P.press("icons", "wide"); assert.ok(P.G.wide && P.document.getElementById("stage").classList.contains("full")); P.press("fnR", "rightmap"); assert.equal(P.ui.off.right, false, "displays come back one by one [B]"); P.press("icons", "wide"); P.press("icons", "night"); assert.match(P.G.line, /socket/); assert.equal(P.G.gear.night, undefined);
  P.key("h"); assert.equal(P.document.getElementById("keys").hidden, false); P.key("Escape"); assert.equal(P.document.getElementById("keys").hidden, true);
});
test("less motion: a key is one step, the latch keeps still, no gliding", () => {
  const P = load({ reduced: true }), { G } = P; G.read.add("iria1"); const { x, y, a } = G.me; P.down("ArrowUp"); near(Math.hypot(G.me.x - x, G.me.y - y), .45, .01, "one step"); const p = [G.me.x, G.me.y]; P.run(1); assert.deepEqual([G.me.x, G.me.y], p); P.down("ArrowRight"); near(G.me.a - a, Math.PI / 8, 1e-9, "one turn");
  G.power = true; G.dive(); P.run(.2); assert.equal(G.net.still, true); const lo = new Uint32Array(64000), lo2 = new Uint32Array(64000); G.net.s = 47; P.V.wires(lo, G.net, { still: true }); G.net.t += 3; P.V.wires(lo2, G.net, { still: true }); assert.ok(lo.every((c, i) => c === lo2[i]));
});
test("sound is off until it is asked for", () => { const P = load(); P.G.hurt(5); P.run(3); assert.deepEqual(P.heard, []); P.document.getElementById("sound").click(); assert.equal(P.document.getElementById("sound").attrs["aria-pressed"], "true"); assert.ok(P.heard.includes("start")); });
test("every message fits its pages and every text its display", () => {
  const { Q, X, A } = load(); for (const [id, m] of Object.entries(X.MAIL)) { const p = Q.pages(id); assert.ok(p.length <= 2 || id === "iria2" || p.length <= 3, id); for (const l of p.flat()) assert.ok(A.width(l) <= 290, l); assert.ok(A.width(m.subject) <= 144 && A.wrap("Sender: " + m.from, 142).length <= 2); for (const c of m.body) assert.ok(c === "\n" || A.FONT[c], `no letter for ${c}`); } for (const t of Object.values(X.THINGS)) { assert.ok(A.wrap(t.about, 142).length <= 4, t.name); assert.ok(A.width(t.name) <= 110); }
});
test("names of the game stay out, and the name of the tribute is its own", () => {
  const all = (html.replace(/docs\/[\w-]+\.html/, "") + FILES.map(read).join("\n")).toLowerCase(); for (const w of ["system shock", "shodan", "trioptimum", "citadel", "looking glass", "nightdive", "origin systems", "lansing", "diego", "d'arcy", "parovski", "honig", "magpulse", "skorpion", "stamup", "b'serk", "sparq", "pulser", "drill", "decoy", "recall", "fullscreen mode", "cyborg", "eel zapper", "botbounce", "std access"]) assert.ok(!all.includes(w), w);
  const others = fs.readFileSync(path.join(__dirname, "../systems.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((s) => s.slug !== "system-shock-mfd"); assert.ok(others.every((s) => s.homage !== "CARLINGA")); assert.ok(!/https?:|fetch\(|import\(/.test(FILES.map(read).join("")), "nothing is asked from the network");
});
console.log(`${n} tests passed`);
