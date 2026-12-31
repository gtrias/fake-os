"use strict";
/* DOM-stub test for elite-dangerous-cockpit, same approach as wopr/test.js: no jsdom, the page has
   no build step. Covers the rings against the frame, the scanner as an instrument (what it shows is
   where things are), both deliveries with the keys, what can go wrong at a berth, the energy, the
   jump, the times measured on the clips, the panels and the chart, document.activeElement from the
   first moment, reduced motion, sound off by default, and that no protected name reaches the
   interface. The pen of the stub refuses a coordinate that is not a number.
   The real keys, mouse and touch are in capture.js --play.
   Run: node elite-dangerous-cockpit/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), HTML = read("index.html"), CODE = ["flight.js", "shapes.js", "view.js", "app.js"], same = (a, b, why) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, why);
const near = (a, b, by, why) => assert.ok(Math.abs(a - b) <= by, `${why || ""}: ${a} is not ${b} ± ${by}`);

function open({ reduced = false, width = 1280, height = 720, draw = false } = {}) {
  let now = 0, frames = [], audio = 0, drawn = 0; const listeners = {}, ids = new Map();
  const pen = { measureText: (t) => ({ width: t.length * 9 }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, setLineDash() {}, drawImage() { drawn++; } }, fade = { addColorStop(at, c) { assert.ok(at >= 0 && at <= 1 && !/NaN|undefined/.test(c), `colour ${at} ${c}`); } };
  for (const k of "setTransform clearRect fillRect strokeRect fillText beginPath closePath moveTo lineTo arc ellipse fill stroke createLinearGradient createRadialGradient".split(" ")) pen[k] = (...a) => { drawn++; for (const n of a) if (typeof n === "number" ? !Number.isFinite(n) : /undefined|NaN/.test(String(n))) throw new Error(`${k}(${a})`); if (k === "arc" && a[2] < 0) throw new Error("a circle turned inside out"); return k.startsWith("create") ? fade : undefined; };
  const part = (e, one) => { const m = /^([a-z]+)?((?:\.[\w-]+|#[\w-]+|\[[^\]]+\])*)$/.exec(one); assert.ok(m, one); if (m[1] && e.tagName.toLowerCase() !== m[1]) return false; for (const [q] of m[2].matchAll(/\.[\w-]+|#[\w-]+|\[[^\]]+\]/g)) { if (q[0] === "." && !e.className.split(" ").includes(q.slice(1))) return false; if (q[0] === "#" && e.id !== q.slice(1)) return false; if (q[0] === "[") { const [k, v] = q.slice(1, -1).split("="); if (!(k in e.own) || (v !== undefined && e.own[k] !== v.replace(/"/g, ""))) return false; } } return true; };
  const fits = (e, css) => { const bits = css.split(" "); if (!part(e, bits.pop())) return false; for (let p = e.parent; bits.length && p; p = p.parent) if (part(p, bits[bits.length - 1])) bits.pop(); return !bits.length; };
  class El {
    constructor(tag, own = {}) { Object.assign(this, { tagName: tag.toUpperCase(), own: { ...own }, on: {}, children: [], parent: null, text: "", hidden: "hidden" in own, className: own.class || "", width: 0, height: 0 }); const vars = this.vars = {}; this.style = { setProperty(k, v) { assert.ok(!/NaN|undefined/.test(v), k + v); vars[k] = v; } }; this.classList = { toggle: (c, yes) => { this.className = this.className.split(" ").filter((k) => k && k !== c).concat(yes ? c : []).join(" "); }, contains: (c) => this.className.split(" ").includes(c) }; }
    get id() { return this.own.id || ""; } get disabled() { return "disabled" in this.own; }
    get textContent() { return this.text + this.children.map((k) => k.textContent).join(""); } set textContent(v) { this.text = String(v); this.children = []; }
    get firstChild() { return this.children[0] || null; }
    appendChild(n) { n.parent = this; this.children.push(n); return n; } removeChild(n) { this.children.splice(this.children.indexOf(n), 1); if (n.contains(document.activeElement)) document.activeElement = document.body; n.parent = null; }
    setAttribute(k, v) { this.own[k] = String(v); } getAttribute(k) { return this.own[k] ?? null; } addEventListener(t, f) { (this.on[t] ??= []).push(f); } setPointerCapture() {}
    fire(t, more = {}) { const e = { target: this, pointerId: 1, preventDefault() {}, ...more }; for (const f of this.on[t] || []) f(e); } click() { if (!this.disabled) this.fire("click"); }
    focus() { for (let n = this; n; n = n.parent) if (n.hidden) return; if (!this.disabled) document.activeElement = this; }
    contains(n) { for (; n; n = n.parent) if (n === this) return true; return false; } closest(css) { for (let n = this; n; n = n.parent) if (fits(n, css)) return n; return null; }
    all(out = []) { for (const k of this.children) { out.push(k); k.all(out); } return out; } querySelectorAll(css) { return this.all().filter((e) => e.tagName && fits(e, css)); } querySelector(css) { return this.querySelectorAll(css)[0] || null; }
    getBoundingClientRect() { return { left: 0, top: 0, x: 0, y: 0, width, height }; } getContext() { return pen; }
  }
  /* The tree of index.html, so that Tab goes the way it does in a browser. */
  const body = new El("body"); let into = body;
  for (const [, shut, tag, rest, alone] of HTML.slice(HTML.indexOf("<body>") + 6, HTML.indexOf("<noscript>")).matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*?)(\/?)>([^<]*)/gi)) {
    if (shut) { into = into.parent; continue; } const own = {}; for (const [, k, v] of rest.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) own[k] = v ?? ""; const e = into.appendChild(new El(tag, own)); if (own.id) ids.set(own.id, e); if (tag !== "br" && !alone) into = e;
  }
  const document = { body, activeElement: body, hidden: false, getElementById: (id) => ids.get(id) || null, createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createTextNode: (t) => { const e = new El("text"); e.tagName = ""; e.text = t; return e; }, querySelector: (c) => body.querySelector(c), querySelectorAll: (c) => body.querySelectorAll(c) };
  const window = { document, devicePixelRatio: 1, matchMedia: () => ({ matches: reduced }), addEventListener: (t, f) => (listeners[t] ??= []).push(f), requestAnimationFrame: (f) => frames.push(f), AudioContext: class { constructor() { audio++; this.currentTime = 0; this.destination = {}; } resume() {} createOscillator() { return { type: "", frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createBiquadFilter() { return this.createOscillator(); } createGain() { return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } } };
  const context = vm.createContext({ window, document, console, Math, Map, Set, Uint8ClampedArray, Float32Array }); for (const f of CODE) vm.runInContext(read(f), context, { filename: f });
  const G = window.WHEELHOUSE; if (!draw) G.W.draw = () => {}; /* the drawing has its own test below */
  const send = (type, key, more = {}) => { let stopped = false; const e = { key, target: document.activeElement, repeat: false, preventDefault() { stopped = true; }, ...more }; for (const f of listeners[type]) f(e); return stopped; };
  const pass = (ms) => { for (let end = now + ms; now < end;) { now = Math.min(end, now + 16); const list = frames; frames = []; for (const f of list) f(now); } };
  const stops = () => body.all().filter((e) => e.tagName && (["BUTTON", "A"].includes(e.tagName) || e.own.tabindex === "0") && !e.disabled && (() => { for (let n = e; n; n = n.parent) if (n.hidden) return false; return true; })());
  const p = { G, F: G.F, get S() { return G.S; }, $: (id) => ids.get(id), document, pass, down: (k) => send("keydown", k), up: (k) => send("keyup", k), get drawn() { return drawn; }, audio: () => audio, stops, focus: () => document.activeElement.id || document.activeElement.textContent.trim(), css: (c) => body.querySelector(c),
    key(k, ms = 32) { const e = document.activeElement, stopped = send("keydown", k); if (k === "Enter" && !stopped && ["BUTTON", "A"].includes(e.tagName)) e.click(); send("keyup", k); pass(ms); return stopped; },
    tab(back) { const all = stops(), i = all.indexOf(document.activeElement); (all[i + (back ? -1 : 1)] || body).focus(); if (!all[i + (back ? -1 : 1)]) document.activeElement = body; return document.activeElement; },
    until(test, why, ms = 90000) { for (let t = 0; t < ms; t += 48) { if (test()) return; pass(48); } assert.fail("never: " + why + " (" + G.F.guide(G.S).say + ")"); },
    /* What a pilot does over a berth, with the arrows and S. */
    land() { const on = new Set(), set = (k, yes) => { if (yes && !on.has(k)) { on.add(k); send("keydown", k); } else if (!yes && on.delete(k)) send("keyup", k); }; for (let i = 0; i < 4000 && G.S.mode === "hover"; i++) { const q = G.F.over(G.S), v = G.S.vel, x = q[0] + v[0], z = q[2] + v[2]; set("ArrowRight", x < -4); set("ArrowLeft", x > 4); set("ArrowUp", z < -4); set("ArrowDown", z > 4); set("s", Math.abs(q[0]) < 9 && Math.abs(q[2]) < 9); pass(32); } for (const k of [...on]) set(k, false); },
  };
  pass(48); return p;
}

/* ---- the rings: radii read on the corrected frame ---- */
{
  const { F, G } = open(), seen = [.304, .592, .7, .764, .816, .856, .888, .92, .955, 1]; seen.forEach((r, i) => near(F.ring(i + 1), r, .026, "ring " + (i + 1)));
  for (let d = 0; d < 11; d += .1) assert.ok(F.ring(d + .1) > F.ring(d), "farther is farther out");
  const [x0, y0] = G.W.disc(0, 1), [x1, y1] = G.W.disc(0, -1), [x2] = G.W.disc(.9731, -.2305); near(x0, 958.5, .1, "middle"); near(y0, 810.4, 1, "top of the rim"); near(y1, 1003, 1, "foot of the rim"); near(x2, 1161, 3, "right of the rim"); near(x1, 958.5, .1, "middle");
  const [a, b] = G.W.disc(Math.sin(G.W.CONE) * .938, Math.cos(G.W.CONE) * .938); near(a, 1040, 5, "end of the right line"); near(b, 823, 5, "end of the right line");
}

/* ---- the scanner shows where things are around the ship ---- */
{
  const { F, G, S } = open(), put = (yaw, pitch, roll, at) => { Object.assign(S, { p: [100, 200, 300], yaw, pitch, roll }); S.contacts = [{ id: "x", name: "X", kind: "ship", what: "", lines: [], at: () => at }]; S.target = "x"; return F.scan(S)[0]; };
  let c = put(0, 0, 0, [100, 200, 2300]); near(c.x, 0, 1e-9); near(c.z, F.ring(2000 / S.range * 10), 1e-9, "ahead is up on the disc"); near(c.h, 0, 1e-9, "level: no pole"); near(c.away, 2000, 1e-6);
  c = put(0, 0, 0, [1100, 200, 300]); assert.ok(c.x > 0 && Math.abs(c.z) < 1e-9, "right is right"); c = put(Math.PI / 2, 0, 0, [1100, 200, 300]); assert.ok(c.z > 0 && Math.abs(c.x) < 1e-9, "the same thing is ahead after a turn to the right");
  c = put(0, 0, 0, [100, 900, 1300]); assert.ok(c.h > 0, "higher: the pole goes up"); c = put(0, 0, 0, [100, -500, 1300]); assert.ok(c.h < 0, "lower: down"); c = put(0, 0, Math.PI, [100, 900, 1300]); assert.ok(c.h < 0, "upside down, up is down");
  c = put(0, 0, 0, [100, 200, 90300]); near(c.z, 1, 1e-9, "beyond the range: on the rim"); assert.ok(c.beyond);
  /* the two lines are the sides of the window */
  for (let i = 0; i < 60; i++) { const a = -1.4 + i * .047, d = put(.7, 0, 0, [100 + 4000 * Math.sin(.7 + a), 200, 300 + 4000 * Math.cos(.7 + a)]), cam = G.W.camera(Object.assign(S, { t: i })), q = cam.m.map((m) => m[0] * 4000 * Math.sin(.7 + a) + m[2] * 4000 * Math.cos(.7 + a)), x = cam.c[0] + cam.f * q[0] / q[2], inWindow = q[2] > 0 && x > 0 && x < 1280; if (Math.abs(Math.abs(a) - G.W.CONE) > .03) assert.strictEqual(Math.abs(Math.atan2(d.x, d.z)) < G.W.CONE, inWindow, "angle " + a); }
  S.shares = [3, 3, 3, 0]; S.contacts.push({ id: "y", name: "Y", kind: "ship", what: "", lines: [], at: () => [100, 200, 5300] }); assert.ok(!F.scan(S)[1].seen, "without energy the eyes do not reach"); S.shares = [3, 3, 3, 3]; assert.ok(F.scan(S)[1].seen);
}

/* ---- the focus: in the cockpit from the first moment, and never held there ---- */
for (const reduced of [false, true]) {
  const p = open({ reduced }), { document } = p; assert.strictEqual(document.activeElement.id, "stage", "without a click"); assert.strictEqual(p.tab().id, "go", "the first Tab goes to the next step"); p.key("Enter"); assert.ok(p.S.ask !== null, "and Enter there asks for a berth");
  const q = open({ reduced }); q.key("Enter"); assert.ok(q.S.ask !== null, "the first Enter, with no Tab before, too"); let n = 0; while (q.document.activeElement !== q.document.body) { assert.ok(q.$("stage").contains(q.document.activeElement) && n++ < 14); q.tab(); } assert.ok(q.tab().closest(".site-bar"), "Tab gets out of the cockpit");
  const link = q.document.activeElement, before = JSON.stringify([q.S.berth, q.S.mode]); assert.ok(!q.down("Enter"), "Enter on a link of the bar opens the link"); q.down("g"); assert.ok(!q.S.legs && before === JSON.stringify([q.S.berth, q.S.mode]) && link.tagName === "A", "and the keys of the ship sleep there");
}

/* ---- both deliveries, with the keys ---- */
{
  const p = open(), { F, G, S, $ } = p; assert.match($("say").textContent, /Twelve crates of lemons.*Ask for a berth/); near(F.distance(S), 5810, 25, "as far as in the frame");
  p.key("Enter"); assert.match($("say").textContent, /answering/); p.pass(1500); assert.strictEqual(S.berth.n, 3); assert.strictEqual(F.sign(S)[0], "BERTH 3 IS YOURS UNTIL"); const left = Math.ceil(S.berth.left); p.pass(1000); near(Math.ceil(S.berth.left), left - 1, 1, "a second for each second");
  p.key("a"); p.until(() => !S.aim, "turned"); assert.ok(Math.hypot(...F.off(S, "tallow")) < .02); p.down("w"); p.pass(2200); p.up("w"); assert.strictEqual(S.throttle, 1); p.until(() => S.mode === "hover", "over the berth"); assert.ok(F.over(S)[1] > 0 && S.v < 60, "slow enough");
  p.key("Enter"); assert.ok(S.legs); assert.match($("say").textContent, /Bring the ship over the red rings: .* m/); p.land(); assert.strictEqual(S.mode, "down"); assert.ok(S.unload !== null); p.until(() => S.done.length === 1, "unloaded"); same([S.done[0].whole, S.done[0].bumps, S.crates], [12, 0, 0]); p.pass(120); assert.ok(!$("menu").hidden && /TALLOW/.test($("menu").textContent) && /12 OF 12/.test($("menu").textContent)); assert.ok(/px$/.test($("stage").vars["--mx"]));
  p.key("Enter"); assert.strictEqual(S.order, 1); p.key("Enter"); assert.ok(G.ui.chart); assert.strictEqual(p.focus(), "Set course"); p.key("Enter"); assert.strictEqual(S.course, "saltern"); assert.strictEqual(p.focus(), "CLOSE"); p.key("Enter"); assert.ok(!G.ui.chart); assert.strictEqual(p.focus(), "stage");
  p.key("Enter"); assert.strictEqual(S.mode, "rise"); p.until(() => S.mode === "fly", "up"); assert.ok(!S.legs && !S.berth); p.key("j"); assert.strictEqual(S.mode, "fly"); assert.match($("say").textContent, /Too near to jump/); p.key("Enter"); p.until(() => !F.tooNear(S), "far enough"); p.pass(200); p.key("Enter"); assert.strictEqual(S.mode, "jump"); p.until(() => S.system === "saltern" && S.mode === "fly", "Saltern");
  p.key("Enter"); p.pass(1500); assert.strictEqual(S.berth.n, 1); for (let i = 0; i < 60 && S.mode === "fly"; i++) { if (!F.guide(S).wait) p.key("Enter"); p.pass(900); } assert.strictEqual(S.mode, "hover"); p.key("g"); p.land(); p.until(() => S.done.length === 2, "the second"); assert.strictEqual(S.done[1].goods, "FIG SAPLINGS"); p.pass(200); p.key("Enter"); assert.ok(S.over); p.pass(200); assert.match($("menu").textContent, /BOTH ORDERS DELIVERED.*LEMONS: 12 OF 12/); p.key("Enter"); assert.strictEqual(p.S.done.length, 0, "another day"); assert.strictEqual(p.focus(), "stage");
}

/* ---- what can go wrong ---- */
{
  const ready = (at, legs = true) => { const p = open(), { F, S } = p; F.DO.ask(S); for (let i = 0; i < 90; i++) F.step(S, 1 / 60); Object.assign(S, { p: [80 + at[0], -420 + at[1], -1500 + at[2]], mode: "hover", vel: [0, 0, 0], legs, v: 0 }); return p; }, run = ({ F, S }, s, h) => { for (let i = 0; i < s * 60; i++) F.step(S, 1 / 60, h); };
  let p = ready([0, 6, 0], false); run(p, 3, { slow: 1 }); assert.strictEqual(p.S.mode, "hover", "no legs, no landing"); assert.strictEqual(p.S.whole, 11, "a crate cracks"); assert.ok(p.S.skin < 100);
  p = ready([20, 6, 0]); run(p, 3, { slow: 1 }); assert.strictEqual(p.S.mode, "hover"); assert.strictEqual(p.F.sign(p.S)[0], "NOT ON THE MARK"); assert.strictEqual(p.S.whole, 12); assert.ok(p.F.over(p.S)[1] > 0);
  p = ready([0, 40, 0]); p.S.berth.left = .5; run(p, 1); assert.strictEqual(p.S.berth, null); assert.strictEqual(p.S.mode, "fly"); assert.match(p.F.guide(p.S).say, /Ask for a berth/, "one can ask again");
  p = ready([0, 40, 0]); run(p, 60, { x: 1 }); assert.strictEqual(p.S.mode, "fly", "too far: the scanner comes back");
  p = open(); Object.assign(p.S, { p: [0, 0, -900], yaw: 0, pitch: 0, v: 240, throttle: 1 }); run(p, 3); assert.ok(p.S.bumps >= 1 && p.S.skin < 100 && p.S.whole === 12, "the skin takes a bump"); for (let i = 0; i < 5; i++) { Object.assign(p.S, { p: [0, 0, -700], v: 240, throttle: 1, skin: 0 }); run(p, 2); } assert.ok(p.S.whole < 12 && p.S.hull < 100, "without skin the crates crack"); assert.ok(p.S.hull >= 20, "nobody dies here");
  p = open(); p.F.enter(p.S, "saltern"); Object.assign(p.S, { pitch: -1, v: 200, throttle: 1, p: [0, 90, -2000] }); run(p, 3); assert.ok(p.S.p[1] >= 3 && p.S.bumps === 1, "the ground stops the ship");
  p = open(); run(p, 5000); p.F.DO.full(p.S); run(p, 4000); assert.ok(p.S.fuel >= .1, "the tank never runs dry"); assert.strictEqual(p.F.DO.ask(p.S), "Too far to ask."); assert.strictEqual(p.F.DO.takeOff(p.S), "");
}

/* ---- the energy: four columns, twelve parts ---- */
{
  const p = open(), { F, S } = p, sum = () => S.shares.reduce((a, b) => a + b); same(S.shares, [3, 3, 3, 3]); const slow = F.top(S); p.key("1"); assert.strictEqual(S.shares[0], 4); assert.strictEqual(sum(), 12); assert.ok(F.top(S) > slow); for (let i = 0; i < 40; i++) { F.DO.share(S, i % 4, i % 3 ? 1 : -1); assert.strictEqual(sum(), 12); assert.ok(S.shares.every((v) => v >= 0 && v <= 4)); }
  assert.ok(!/\bRST\b|\bSYS\b|\bENG\b|\bWEP\b/.test(CODE.map(read).join("")), "not the columns of the game");
}

/* ---- the jump: order and times of the clips ---- */
{
  const p = open(), { F, S } = p; assert.match(F.DO.jump(S), /course/); assert.strictEqual(F.DO.course(S, "fennel"), "Too far for this ship."); assert.strictEqual(F.DO.course(S, "lavender"), ""); F.DO.jump(S); p.until(() => S.jump.phase === "charge", "aligned"); const at = {}; let was = ""; for (let i = 0; i < 1200 && S.jump; i++) { if (S.jump.phase !== was) { was = S.jump.phase; at[was] = S.t; } F.step(S, 1 / 60); }
  same(Object.keys(at), ["charge", "count", "dark", "exit"]); assert.ok(at.count - at.charge >= 2.98, "the bar takes three seconds or more"); near(at.dark - at.count, 5, .1, "the count"); assert.strictEqual(S.system, "lavender");
  assert.strictEqual(F.DO.ask(S), "Nobody here gives berths."); p.pass(200); assert.match(p.$("say").textContent, /Lemons for Three Pines/, "the way back"); assert.strictEqual(F.DO.course(S, "threepines"), ""); F.DO.jump(S); p.key("Escape"); assert.strictEqual(S.mode, "fly", "Esc calls it off"); F.DO.jump(S); p.until(() => S.system === "threepines" && S.mode === "fly", "home again"); assert.match(F.guide(S).say, /Ask for a berth/);
}

/* ---- S2: the opening, measured on the clip, and the pages ---- */
{
  const p = open(), { G, $, S } = p, phase = () => $("panel").getAttribute("data-phase"); p.down("q"); p.pass(100); assert.ok(G.W.V.turn < 0 && G.W.V.turn > -1, "the head turns"); assert.strictEqual(p.focus(), "PLACES"); p.pass(110); near(G.W.V.turn, -1, .02, "in .2 s"); assert.strictEqual(phase(), "tiles"); p.pass(260); assert.strictEqual(phase(), "tiles", ".4 s of triangles"); p.pass(130); assert.strictEqual(phase(), "frame"); p.pass(640); assert.strictEqual(phase(), "on", "whole at about 1.2 s"); assert.match($("panel").style.transform, /^matrix3d\(/);
  const rows = $("sheet").querySelectorAll(".row"); assert.ok(rows.length > 12); rows.find((r) => /SEAGULL/.test(r.textContent)).click(); assert.strictEqual(S.target, "seagull"); $("sheet").querySelectorAll(".row").find((r) => /SALTERN/.test(r.textContent)).click(); assert.strictEqual(S.course, "saltern"); assert.ok($("sheet").querySelectorAll(".far").length >= 4 && /TOO FAR/.test($("sheet").textContent));
  p.key("Escape"); assert.strictEqual(p.focus(), "stage"); assert.ok($("panel").hidden); p.pass(300); near(G.W.V.turn, 0, 1e-9);
  p.key("e"); p.pass(1300); for (const [i, words] of [[1, /Twelve parts/], [2, /LEMONS.*NURI PLA/], [3, /rings are ten/], [4, /aboard/], [5, /Next step/]]) { const tab = $("sheet").querySelectorAll("[role=tab]")[i]; tab.click(); p.pass(300); assert.match($("sheet").textContent, words); assert.strictEqual($("sheet").querySelector("[aria-selected=true]"), p.document.activeElement); }
  $("sheet").querySelectorAll("[role=tab]")[0].click(); $("sheet").querySelectorAll("button").find((b) => /LEGS/.test(b.textContent)).click(); assert.ok(S.legs, "the buttons of the panel work"); p.key("ArrowRight"); assert.strictEqual(p.focus(), "ENERGY", "the arrows go along the tabs"); p.key("q"); assert.strictEqual(G.ui.side, -1, "from one side to the other"); $("sheet").querySelectorAll("[role=tab]")[2].click(); $("sheet").querySelector(".wide-button").click(); assert.ok(S.ask !== null, "a berth can be asked for here too");
}

/* ---- S7: the chart ---- */
{
  const p = open(), { G, $, S, F } = p; p.key("m"); assert.ok(!$("chart").hidden); const clock = S.t; p.pass(500); assert.strictEqual(S.t, clock, "time stands still under the chart"); const yaw = G.map.yaw; p.key("ArrowRight"); assert.ok(G.map.yaw > yaw); p.key("+"); assert.ok(G.map.zoom > 1); $("column").querySelectorAll("[role=tab]")[1].click(); assert.strictEqual($("column").querySelectorAll("[data-sun]").length, F.SYSTEMS.length); $("column").querySelectorAll("[data-sun]").find((b) => /FENNEL/.test(b.textContent)).click(); assert.ok($("card").querySelector("button").disabled, "too far"); assert.strictEqual(S.course, null);
  const [id, x, y] = G.map.spots.find((s) => s[0] === "juniper"); $("suns").fire("pointerdown", { clientX: x, clientY: y }); $("suns").fire("pointerup", { clientX: x, clientY: y }); assert.strictEqual(G.map.pick, id); $("go").click(); assert.strictEqual(S.course, "juniper"); $("go").click(); assert.ok(!G.ui.chart, "the button of the strip sets the course and then shuts the chart");
}

/* ---- mouse and finger ---- */
{
  const p = open(), { G, S, $ } = p, hud = $("hud"), yaw = S.yaw; hud.fire("pointerdown", { clientX: 600, clientY: 200 }); hud.fire("pointermove", { clientX: 690, clientY: 200 }); assert.ok(!$("stick").hidden); p.pass(600); hud.fire("pointerup"); assert.ok(S.yaw > yaw + .05, "a drag steers"); assert.ok($("stick").hidden); same([G.hold().x, G.hold().y], [0, 0]);
  const at = (x, y) => { const [a, b] = G.W.spot("dash", x, y); hud.fire("pointerdown", { clientX: a, clientY: b }); hud.fire("pointerup"); }; at(1210, 856); assert.ok(S.throttle > .98); at(1140, 1006); assert.ok(S.throttle < 1.01); at(860, 1014); assert.strictEqual(S.range, 1000); at(200, 830); assert.notStrictEqual(S.target, "tallow"); const [ix, iy] = G.W.spot("top", 237, 84); hud.fire("pointerdown", { clientX: ix, clientY: iy }); assert.match($("sheet").textContent, /12 CRATES OF LEMONS/, "the envelope opens the orders");
}

/* ---- every screen draws, wide and narrow, with real numbers ---- */
for (const [width, height, reduced] of [[1200, 675], [360, 480], [844, 260], [1280, 660, true]]) {
  const p = open({ width, height, reduced, draw: true }), { F, G, S } = p, look = (why) => { const n = p.drawn; p.pass(16); assert.ok(p.drawn > n + 200, why); }; look("flight"); for (const c of [...S.contacts]) { S.target = c.id; look(c.id); } S.target = "tallow"; F.DO.ask(S); p.pass(1600); Object.assign(S, { p: [40, -300, -1700], mode: "hover" }); look("berth"); Object.assign(S, { p: [80, -419.8, -1500], legs: true }); G.later(1, { slow: 1 }); look("down"); G.later(6); look("menu"); F.DO.order(S); F.DO.takeOff(S); G.later(1); look("rise"); G.later(3); S.p = [0, 0, -9000]; F.DO.course(S, "saltern"); F.DO.jump(S);
  for (const phase of ["align", "charge", "count", "dark", "exit"]) { for (let i = 0; i < 2000 && S.jump.phase !== phase; i++) G.later(.02); look(phase); if (phase === "count") { G.later(4.6); look("burst"); } } G.later(3); look("Cinder"); for (const h of [400, 60, 5]) { S.p = [30, h, -200]; look("ground " + h); } G.act("left"); look("left"); G.act("right"); look("right"); G.act("chart"); p.pass(50); assert.ok(G.map.spots.length > 5);
}

/* ---- sound, words, names ---- */
{
  const p = open(); assert.match(HTML, /id="sound" aria-pressed="false">Sound off/); p.key("Enter"); assert.strictEqual(p.audio(), 0, "silent until asked"); p.$("sound").click(); assert.strictEqual(p.audio(), 1); assert.strictEqual(p.$("sound").textContent, "Sound on"); p.pass(100);
  const text = (HTML.replace(/href="\.\.\/docs[^"]*"/, "") + CODE.map(read).join("\n") + read("style.css")).replace(/(docs\/)?elite-dangerous-cockpit(\.md)?/g, "").toLowerCase();
  for (const word of ["elite", "frontier", "horizons", "odyssey", "cobra", "sidewinder", "anaconda", "lakon", "delacy", "faulcon", "orbis", "coriolis", "ocellus", "fermat", "ehrlich", "vo dock", "lhs", "starport", "galnet", "holo-me", "universal cartographics", "cartographics", "thargoid", "harmless", "penniless", "aimless", "cmdr", "commander", "supercruise", "frame shift", "hyperspace", "witchspace", "mass locked", "landing pad", "landing gear", "cargo scoop", "proceed to", "dethrottle", "glide engaged", "blow down", "ship secured", "orion spur", "pilots federation", "raxxla"]) assert.ok(!new RegExp("\\b" + word + "\\b").test(text), "protected or borrowed: " + word);
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(text), "no address of another host"); for (const [, f] of read("style.css").matchAll(/url\(([^)]+)\)/g)) assert.ok(fs.existsSync(path.join(__dirname, f)));
  for (const s of p.F.SYSTEMS) assert.ok(s.note.length > 10 && (s.id === "threepines" || p.F.lightYears("threepines", s.id) > 1));
}

console.log("elite-dangerous-cockpit: all tests pass");
