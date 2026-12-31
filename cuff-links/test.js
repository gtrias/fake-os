"use strict";
/* A whole visit with a stand-in for the browser: keys and buttons as a visitor uses them, then the rules by
   themselves. Covers the focus of a fresh page, the errand, the load and its balance, the route, the decisions, the
   report, the record, calm motion, and the names that must not appear.
   Run: node cuff-links/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), FILES = ["texts.js", "icons.js", "relief.js", "trip.js", "app.js"];
const html = read("index.html");
/* One survey for all the pages of this test; app.js still asks for it in the same way. */
const LAND = require("./relief.js"), made = {}, ways = {};
const survey = { make(seed, places) { made[seed] ||= LAND.make(seed, places); return { ...made[seed], cover: new Uint8Array(made[seed].cover.length), trails: [] }; }, trail: (r, a, b) => (ways[[a, b]] ||= LAND.trail(r, a, b)), paint: LAND.paint, draw() {} };

function boot({ reduced = false, wide = true } = {}) {
  let active = null; const timers = [], frames = [], listeners = {};
  class El {
    constructor(tag) { this.tag = tag.toLowerCase(); this.attrs = {}; this.kids = []; this.parent = null; this.on = {}; this.style = { setProperty() {} }; }
    get classList() { return { toggle: () => {}, contains: (c) => (this.attrs.class || "").split(" ").includes(c) }; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
    append(...kids) { for (const k of kids) { if (k instanceof El) k.parent = this; this.kids.push(k); } }
    replaceChildren(...kids) { if (active && this.has(active)) active = document.body; this.kids = []; this.append(...kids); }
    has(e) { for (let p = e; p; p = p.parent) if (p === this) return true; return false; }
    all(out = []) { for (const k of this.kids) if (k instanceof El) { out.push(k); k.all(out); } return out; }
    get textContent() { return this.kids.map((k) => (k instanceof El ? k.textContent : k)).join(""); } set textContent(t) { this.kids = [String(t)]; }
    get hidden() { return "hidden" in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; }
    querySelectorAll(sel) { const [, k, v] = /^\[([\w-]+)(?:="([^"]*)")?\]/.exec(sel) || [], not = [...sel.matchAll(/:not\(\[([\w-]+)\]\)/g)].map((m) => m[1]); return this.all().filter((e) => (k ? k in e.attrs && (v === undefined || e.attrs[k] === v) : e.tag === sel) && !not.some((n) => n in e.attrs)); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    closest(sel) { for (let p = this; p; p = p.parent) { if (sel === ".site-bar" ? p.id === "bar" : sel === "#stage button" ? p.tag === "button" && stage.has(p) : false) return p; } return null; }
    addEventListener(t, f) { (this.on[t] ||= []).push(f); } fire(t, e = {}) { for (const f of this.on[t] || []) f({ preventDefault() {}, target: this, ...e }); }
    click() { if (!("disabled" in this.attrs)) this.fire("click"); } focus() { active = this; }
    getBoundingClientRect() { return wide ? { left: 0, top: 45, width: 1920, height: 1080 } : { left: 0, top: 45, width: 360, height: 400 }; }
    getContext() { return this.ctx ||= new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "createLinearGradient" ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); }
  }
  const ids = {}, body = new El("body"), bar = new El("nav"), stage = new El("main"); bar.id = "bar"; body.append(bar, stage);
  for (const [, tag, id] of html.matchAll(/<(\w+)[^>]*\bid="([\w-]+)"/g)) { const e = id === "stage" ? stage : new El(tag); e.id = id; ids[id] = e; if (e !== stage) (["help", "sound"].includes(id) ? bar : stage).append(e); }
  ids.keys.hidden = true;
  const document = { body, documentElement: new El("html"), createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), getElementById: (id) => ids[id] || stage.all().find((e) => e.attrs.id === id) || null, addEventListener: (t, f) => { (listeners[t] ||= []).push(f); }, get activeElement() { return active || body; } };
  const box = { document, console, Uint32Array, Uint8ClampedArray, Path2D: class {}, setTimeout: (f) => timers.push(f), requestAnimationFrame: (f) => frames.push(f) };
  box.window = Object.assign(new El("window"), { devicePixelRatio: 1, matchMedia: (q) => ({ matches: q.includes("motion") ? reduced : !wide, addEventListener() {} }), scrollTo() {} });
  vm.createContext(box); for (const f of FILES) { vm.runInContext(read(f), box, { filename: f }); if (f === "relief.js") Object.assign(vm.runInContext("RELIEF", box), survey); } // the picture is checked in capture.js
  const first = document.activeElement;
  while (timers.length) timers.shift()();
  const C = box.window.FOOTPATH, by = (k) => stage.querySelector(`[data-key="${k}"]`);
  const page = {
    C, S: C.S, by, ids, stage, first, document, get focus() { return document.activeElement.getAttribute("data-key"); },
    text: () => ids.said.textContent, words: () => [...stage.all().flatMap((e) => [e.kids.filter((k) => typeof k === "string").join(" "), e.attrs["aria-label"], e.attrs.title])].filter(Boolean).join("\n"),
    key(key, more = {}) { let stop = false; const e = { key, target: document.activeElement, preventDefault() { stop = true; }, ...more }; for (const f of listeners.keydown) f(e); if (!stop && (key === "Enter" || key === " ") && document.activeElement.tag === "button") document.activeElement.click(); },
    /* Tab as the browser does it: the next button in the order of the page. */
    tab() { const all = [bar, ...bar.all(), ...stage.all()].filter((e) => e.tag === "button" && !("disabled" in e.attrs) && !hiddenIn(e)); const i = all.indexOf(document.activeElement); all[i + 1]?.focus(); return document.activeElement; },
    run(s, until = () => false) { for (let t = 0; t < s && !until(); t += .05) C.step(.05); },
  };
  const hiddenIn = (e) => { for (let p = e; p; p = p.parent) if ("hidden" in p.attrs) return true; return false; };
  return Object.assign(page, box.window.FOOTPATH && { box, R: vm.runInContext("RELIEF", box), P: vm.runInContext("TRIP", box), T: vm.runInContext("TEXTS", box) });
}
const tests = []; const test = (name, fn) => tests.push([name, fn]);

test("a fresh page: focus inside the tribute, the first Tab and Enter act there", () => {
  const p = boot();
  assert.equal(p.first.getAttribute("data-key"), "next", "focus is there before the relief is ready");
  assert.equal(p.document.activeElement.getAttribute("data-key"), "next"); assert.equal(p.document.activeElement.closest(".site-bar"), null);
  assert.equal(p.document.activeElement.textContent, "EnterChoose an errand");
  const next = p.tab(); assert.ok(next.closest("#stage button")); assert.equal(next.closest(".site-bar"), null);
  p.by("next").focus(); p.key("Enter"); assert.equal(p.S.screen, "errands"); assert.equal(p.focus, "take");
  const q = boot(); q.document.body.focus?.(); q.ids.stage.focus(); q.key("Enter"); assert.equal(q.S.screen, "errands", "Enter works with no control in focus");
});

test("a whole errand by keyboard, and the second one starts from what the first left", () => {
  const p = boot(), { S } = p;
  p.key("Enter"); p.key("ArrowUp"); assert.notEqual(S.pick, 1, "the arrows choose another errand"); p.by("errand-1").click();
  p.by("take").focus(); p.key("Enter"); assert.equal(S.screen, "load"); assert.equal(p.focus, "ask");
  p.by("confirm").click(); assert.equal(S.screen, "load", "no leaving without what is asked for"); assert.match(p.text(), /Still on the shelf: Lamp glass, Slates/);
  p.key("Enter"); assert.deepEqual([...p.P.carried(S.load)].sort(), ["glass", "slates"]); assert.equal(p.focus, "confirm");
  p.key("Enter"); assert.equal(S.screen, "draw"); assert.equal(p.focus, "point");
  p.key("Enter"); assert.match(p.text(), /Move the sight first/);
  p.key("ArrowRight", { shiftKey: true }); p.run(2); p.key("ArrowDown", { shiftKey: true }); p.run(2); p.key("Enter");
  assert.equal(S.points.length, 2); assert.match(p.text(), /Point 1\. \d+ metres, climbs \d+/); assert.ok(Math.hypot(S.points[1][0] - 1920, S.points[1][1] - 1010) > 150, "the arrows moved the sight");
  p.key("Backspace"); assert.equal(S.points.length, 1); p.C.setOff(); assert.equal(S.screen, "draw", "an open route does not leave"); assert.match(p.text(), /does not reach Wren School/);
  p.key("o"); assert.equal(p.focus, "setoff"); assert.deepEqual([...S.points.at(-1)], [2320, 1500]);
  p.key("Enter"); assert.equal(S.screen, "walk"); p.key("m"); assert.equal(p.by("menu-load"), null, "the load stays as it is on the way"); p.key("Escape"); assert.equal(S.screen, "walk");
  let asked = 0; const seen = new Set();
  for (let i = 0; i < 20 && S.screen === "walk"; i++) { p.run(60, () => S.trip.event || S.screen !== "walk"); if (S.trip.event) { asked++; seen.add(S.trip.event.kind); assert.equal(p.focus, "answer-0"); const before = [S.trip.min, S.trip.breath, S.trip.whole].join(); p.key("2"); assert.ok(!S.trip.event, "an answer goes on"); assert.notEqual([S.trip.min, S.trip.breath, S.trip.whole].join(), before, "and costs what it said"); } }
  assert.ok(asked >= 3 && seen.has("ford") && seen.has("gust"), `decisions: ${[...seen]}`);
  assert.equal(S.screen, "desk"); assert.equal(p.focus, "hand"); assert.ok(S.trip.min > 10 && S.trip.breath < 100);
  p.key("Enter"); assert.equal(S.screen, "report"); assert.equal(S.shown, 0); assert.match(p.by("next").textContent, /Skip/); p.run(6);
  assert.match(p.by("next").textContent, /Next/); assert.equal(S.stones, S.report.n); assert.match(p.ids.hud ? "" : p.words(), /./); assert.match(p.text(), /stones\.$/);
  p.key("Enter"); assert.equal(S.screen, "record"); assert.match(p.words(), /Wren School/); p.key("Enter"); assert.equal(S.screen, "map"); assert.equal(S.phase, "idle"); assert.equal(S.done.length, 1);
  p.key("Enter"); assert.equal(S.pick, 2, "the next open errand is offered");
});

test("the load: weight, balance, frail and level things", () => {
  const p = boot(), { P, T } = p, l = P.shelf(T.errands[1]);
  assert.ok(P.put(l, "hive", "back")); assert.deepEqual([...P.weigh(l).tipping], ["hive"]); assert.ok(P.put(l, "screw", "back"));
  assert.deepEqual(P.weigh(l).crushed.map((c) => c.id), ["hive"], "9 kg on a frail thing"); const bad = P.weigh(l).sway; P.lift(l, "hive", 1); assert.equal(P.weigh(l).crushed.length, 0); assert.ok(P.weigh(l).sway > 0);
  assert.equal(P.refuse(l, "screw", "left"), "Too big for the side"); assert.ok(P.put(l, "sugar", "left")); const lean = P.weigh(l); assert.equal(lean.lean, -5); assert.ok(lean.sway > bad);
  P.put(l, "wax", "back"); P.arrange(l); assert.deepEqual([...l.hands], ["hive"]); assert.equal(P.weigh(l).tipping.length, 0); assert.ok(P.weigh(l).sway < lean.sway, "arranged, it swings less");
  const h = P.shelf(T.errands[2]); for (const id of ["clock", "weights", "blankets", "ladder", "oil", "rope", "waders"]) P.put(h, id, "back"); assert.ok(P.weigh(h).kg <= P.MOST);
  const first = P.shelf(T.errands[0]); first.back = ["slates", "wood", "ladder"]; first.shelf = ["glass"]; first.hands = ["clock", "weights"]; assert.match(P.refuse(first, "glass", "back"), /More than 45 kg/);
  assert.equal(p.C.S.screen, "map"); p.C.take(2); p.by("thing-hive").focus(); p.key("4"); assert.deepEqual([...p.S.load.hands], ["hive"], "4 puts it in the hands"); p.key("5"); assert.ok(p.S.load.shelf.includes("hive"));
});

test("the route: slope, water and weight cost; the same walk gives the same report", () => {
  const p = boot(), { P, R, T, S } = p, r = S.relief, light = P.shelf(T.errands[0]), heavy = P.shelf(T.errands[0]); P.put(light, "glass", "back"); for (const id of ["glass", "slates", "wood", "ladder"]) P.put(heavy, id, "back");
  assert.ok(R.pace(0, 0, 0, 0) > R.pace(.4, 0, 0, 0) && R.pace(0, 0, 0, 0) > R.pace(0, .6, 0, 0) && R.pace(0, 0, 0, 0) > R.pace(0, 0, 0, .9)); assert.ok(R.effort(.4, 0, .5) > 3 * R.effort(0, 0, .5));
  const pts = [[1920, 1010], [2320, 1500]], a = P.route(r, pts, light), b = P.route(r, pts, heavy); assert.ok(b.min > a.min && b.breath > a.breath); assert.ok(a.water > .5, "the straight line crosses the river"); assert.ok(a.samples.some((s) => R.hard(s) === 2));
  const trail = r.trails.find((t) => t.to === "school").line, c = P.route(r, trail, light); assert.ok(c.d > a.d && c.hard < a.hard, "the trail is longer and easier");
  const go = (load, n) => { const t = P.start(r, T.errands[0], load, pts, 35); for (let i = 0; i < 500 && !t.done; i++) { P.walk(t, 25); if (t.event) { const o = P.options(t, t.event).filter((x) => !x.tool); P.answer(t, (o[n] || o[0]).id); } } return P.report(t); };
  assert.deepEqual(JSON.stringify(go(light, 1)), JSON.stringify(go(light, 1))); assert.ok(go(light, 1).whole > go(light, 0).whole, "care keeps the load whole");
  const t = P.start(r, T.errands[0], light, pts, 35); t.event = { kind: "ford", deep: .8 }; assert.ok(!P.answer(t, "span"), "no ladder, no bridge"); const dry = P.shelf(T.errands[0]); for (const id of ["glass", "waders", "ladder"]) P.put(dry, id, "back"); const u = P.start(r, T.errands[0], dry, pts, 35); u.event = t.event;
  assert.ok(P.options(u, u.event)[0].breath < P.options(t, t.event)[0].breath, "waders help"); assert.ok(P.answer(u, "span"));
});

test("the relief: turned, tilted and zoomed, a point of the screen is the same metre", () => {
  const p = boot(), { R, S } = p, r = S.relief;
  for (const v of [{ turn: 0, tilt: 0, zoom: .8 }, { turn: .9, tilt: .7, zoom: 1.4 }, { turn: -2, tilt: 1, zoom: 2.2 }]) { const view = { x: 1700, y: 1000, sx: 900, sy: 530, ...v }, [x, y] = R.pick(r, view, 900, 530); assert.ok(Math.hypot(x - 1700, y - 1000) < 6, `${JSON.stringify(v)} ${x},${y}`); const q = R.project(r, view, 1700, 1000); assert.ok(Math.hypot(q[0] - 900, q[1] - 530) < .01); }
  const z = S.view.zoom, turn = S.view.turn; p.key("+"); p.key("e"); p.run(3); assert.ok(S.view.zoom > z * 1.2 && S.view.turn > turn); p.key("c"); const before = r.cover.reduce((a, c) => a + c, 0); R.lift(r, 2320, 1500, 330); assert.ok(r.cover.reduce((a, c) => a + c, 0) > before, "a house reached lifts the dark squares");
});

test("calm motion, narrow window, menu, start over", () => {
  const p = boot({ reduced: true, wide: false }), { S } = p; assert.equal(S.calm, true); const x = S.view.x; p.key("ArrowRight"); assert.ok(S.view.x > x && !S.goal, "the map jumps, it does not glide");
  p.C.take(1); p.key("l"); p.C.go("draw"); S.phase = "packed"; p.C.follow(); p.C.setOff(); let stops = 0, last = 0; for (let i = 0; i < 4000 && S.screen === "walk"; i++) { p.C.step(.05); if (S.trip.event) p.C.choose(p.P.options(S.trip, S.trip.event)[0].id); if (S.trip.d !== last) { stops++; last = S.trip.d; } } assert.ok(stops < 20, `the walk is ${stops} stills`); assert.equal(S.screen, "desk");
  p.C.handOver(); assert.equal(S.shown, S.report.rows.length + 2, "the report is there at once"); p.key("Enter"); p.key("Enter");
  p.key("m"); assert.equal(S.screen, "menu"); p.by("menu-system").click(); p.key("Escape"); assert.equal(S.screen, "menu"); p.key("Escape"); assert.equal(S.screen, "map", "back twice from the system is the map"); p.C.go("system"); p.by("again").click(); assert.equal(S.stones, 0); assert.equal(S.done.length, 0); assert.equal(S.screen, "map");
});

test("nothing of the work in the interface, nothing from outside", () => {
  const p = boot(); let words = html.replace(/href="[^"]*"/g, ""); const see = () => { words += p.words(); };
  see(); p.C.go("menu"); see(); p.C.go("system"); see();
  for (const e of [1, 2, 3]) { p.C.take(e); see(); for (const id in p.S.load && p.T.things) if (p.by(`thing-${id}`)) { p.by(`thing-${id}`).click(); see(); } p.key("l"); p.C.go("draw"); p.S.phase = "packed"; p.C.follow(); see(); p.C.setOff(); for (let i = 0; i < 6000 && p.S.screen === "walk"; i++) { p.C.step(.05); if (p.S.trip.event) { see(); p.C.choose(p.P.options(p.S.trip, p.S.trip.event)[0].id); } } see(); p.C.handOver(); p.S.shown = 99; p.C.render(); see(); p.S.phase = "reported"; p.C.go("record"); see(); p.C.home(); }
  assert.match(words, /one valley again/, "three errands have an end");
  for (const f of FILES) words += read(f).replace(/^\/\*[\s\S]*?\*\//, "");
  for (const bad of [/death/i, /strand(ing|s\b)/i, /\bbridges?\b/i, /\bBB\b/, /\bSam\b/, /kojima/i, /\blikes?\b/i, /odradek/i, /cuff.?link/i, /chiral/i, /knot/i, /porter/i, /timefall/i, /\bMULE/i, /\bUCA\b/, /decima/i, /awesome/i, /for sam/i]) assert.doesNotMatch(words, bad);
  for (const f of ["index.html", "style.css", "fonts.css", ...FILES]) assert.doesNotMatch(read(f).replace(/http:\/\/www\.w3\.org\/2000\/svg|https:\/\/(github\.com\/notofonts|openfontlicense)[^\s)]*/g, ""), /https?:|\bfetch\(|XMLHttp|import\(/, f);
  assert.match(html, /<body>\s*<!--[^]*?-->\s*<nav class="site-bar"/); assert.match(html, /style\.css">\s*<link rel="stylesheet" href="\.\.\/site\/bar\.css">/);
});

let failed = 0;
for (const [name, fn] of tests) { try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.stack.split("\n").slice(0, 6).join("\n     ")}`); } }
console.log(`${tests.length - failed}/${tests.length} passed`); process.exit(failed ? 1 : 0);
