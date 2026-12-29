"use strict";
/* Whole visits with a stand-in for the browser (without WebGL, so the text and the keys must be enough), then the rules
   and the numbers taken from the stills. The picture itself is checked by capture.js.   node westworld-gunslinger-pov/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), FILES = ["texts.js", "world.js", "round.js", "eye.js", "room.js", "app.js"], html = read("index.html");
const PARK = require("./world.js"), ROUND = require("./round.js"), EYE = require("./eye.js"), TEXTS = require("./texts.js"), ROOM = require("./room.js");

function boot({ reduced = false } = {}) {
  let active = null, frame = null, now = 0; const on = {}, ids = {}, body = make("body"), every = [];
  function make(tag) {
    const attrs = {}, l = {}, e = { tag, attrs, kids: [], parent: null, style: {}, dataset: {}, hidden: false, className: "", own: "", clientWidth: 1440, clientHeight: 600, width: 1, height: 1,
      setAttribute(k, v) { attrs[k] = String(v); }, getAttribute: (k) => attrs[k] ?? null, append(...k) { for (const c of k) if (typeof c === "string") e.own += c; else { c.parent = e; e.kids.push(c); } }, replaceChildren(...k) { e.kids = []; e.own = ""; e.append(...k); },
      get textContent() { return e.own + e.kids.map((k) => k.textContent).join(""); }, set textContent(t) { e.own = String(t); e.kids = []; }, set innerHTML(_) {}, getContext: () => null, getBoundingClientRect: () => ({ left: 0, top: 45, width: 1440, height: 600 }),
      addEventListener(t, f) { (l[t] ||= []).push(f); }, fire(t, v = {}) { for (const f of l[t] || []) f({ target: e, detail: 1, preventDefault() {}, ...v }); }, click() { e.fire("click"); }, focus() { active = e; }, closest(s) { for (let p = e; p; p = p.parent) if (s === ".site-bar" ? p.attrs.class === "site-bar" : false) return p; return null; } };
    return e;
  }
  /* The page as it is written: every tag with its parent, so that Tab and "inside the bar" mean something. */
  const stack = [body]; for (const [, close, tag, rest] of html.slice(html.indexOf("<body>") + 6).matchAll(/<(\/?)([a-z0-9]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>/g)) {
    if (close) { if (stack.length > 1 && stack.at(-1).tag === tag) stack.pop(); continue; } const e = make(tag); for (const [, k, v] of rest.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) { e.attrs[k] = v ?? ""; if (k.startsWith("data-")) e.dataset[k.slice(5)] = v; } e.hidden = "hidden" in e.attrs; if (e.attrs.id) ids[e.attrs.id] = e; stack.at(-1).append(e); every.push(e); if (!["input", "br", "img"].includes(tag)) stack.push(e);
  }
  const tree = (e = body) => e.kids.flatMap((k) => [k, ...tree(k)]), document = { body, getElementById: (id) => ids[id] ?? null, createElement: make, addEventListener: (t, f) => (on[t] ||= []).push(f), get activeElement() { return active || body; }, querySelectorAll: (s) => { const k = /^\[data-(\w+)\]$/.exec(s)[1]; return tree().filter((e) => k in e.dataset); } };
  const window = { devicePixelRatio: 1, matchMedia: () => ({ matches: reduced }), addEventListener() {}, requestAnimationFrame: (f) => { frame = f; } }, box = vm.createContext({ window, document, console });
  for (const f of FILES) vm.runInContext(read(f), box, { filename: f });
  const shown = (e) => { for (let p = e; p; p = p.parent) if (p.hidden) return false; return true; };
  const p = { C: window.CALIU, ids, document, tree, bar: tree().find((e) => e.attrs.class === "site-bar"), text: () => ids.say.textContent,
    run(s, until = () => false) { for (let t = 0; t < s && !until(); t += 1 / 24) { now += 1000 / 24 + .01; frame(now); } },
    key(key, type = "keydown") { let stop = false; for (const f of on[type]) f({ key, target: document.activeElement, preventDefault() { stop = true; } }); if (!stop && type === "keydown" && key === "Enter" && ["button"].includes(document.activeElement.tag)) document.activeElement.fire("click", { detail: 0 }); },
    tab() { const l = tree().filter((e) => ["a", "button"].includes(e.tag) && shown(e)); l[l.indexOf(document.activeElement) + 1].focus(); return document.activeElement; },
    settle() { p.run(60, () => !p.C.S.path && p.C.S.looking === null && p.C.S.phase !== "wait"); } };
  return p;
}
const inBar = (p) => p.document.activeElement.closest(".site-bar") !== null, tests = [], test = (n, f) => tests.push([n, f]);
const right = (p) => { const T = p.C.R.target(p.C.S); p.key(String(ROUND.KINDS.indexOf(T.kind) + 1)); return T.id; };

test("a fresh page: document.activeElement is the big key, the first Tab and Enter act in the tribute", () => {
  let p = boot(); assert.equal(p.document.activeElement, p.ids.act); assert.equal(inBar(p), false); assert.ok(p.bar);
  p.tab(); assert.equal(p.document.activeElement.dataset.name, "visitor"); assert.equal(inBar(p), false);
  p = boot(); p.key("Enter"); p.run(.1); assert.equal(p.C.S.target, "remei"); assert.match(p.text(), /on the wall of the hill/); assert.equal(p.ids.act.textContent, "Go closer");
});
test("the whole round with the keyboard alone, to the book and another evening", () => {
  const p = boot(); for (let i = 0; i < 200 && p.C.S.phase === "round"; i++) { p.key("Enter"); p.settle(); const T = p.C.R.target(p.C.S); if (T && Object.keys(p.C.S.book[T.id].looks).length) right(p); }
  assert.equal(p.C.S.phase, "gate"); assert.equal(p.C.S.found.length, 5); p.key("Enter"); assert.ok(p.C.S.path); p.run(120, () => p.C.S.out >= 1); assert.equal(p.C.S.phase, "end"); assert.match(p.text(), /Five yellow figures/); p.run(.1);
  assert.equal(p.ids.act.textContent, "Open the round book"); p.key("Enter"); assert.equal(p.ids.book.hidden, false); assert.equal(p.document.activeElement, p.ids.again); assert.match(p.ids["book-sum"].textContent, /All five home/); assert.equal(p.ids["book-rows"].kids.length, 14);
  p.key("Enter"); assert.equal(p.ids.book.hidden, true); assert.equal(p.C.S.night, 1); assert.equal(p.C.S.found.length, 0); assert.equal(p.document.activeElement, p.ids.act);
});
test("with buttons: a wrong name costs three minutes, the right one sends the visitor home", () => {
  const p = boot(), by = (k, v) => p.tree().find((e) => e.dataset[k] === v); p.ids.act.click(); p.ids.act.click(); p.settle(); assert.match(p.text(), /Look longer with both sights/);
  p.ids.act.click(); p.settle(); assert.match(p.text(), /^Full colour: Upright/); by("sight", "heat").click(); assert.equal(p.C.S.sight, "heat"); p.ids.act.click(); p.settle(); assert.match(p.text(), /^Infrared: Warm from head to hip/);
  const before = p.C.S.clock; by("name", "machine").click(); assert.equal(p.C.S.clock, before + 3); assert.equal(p.C.S.found.length, 0); by("name", "visitor").click(); assert.deepEqual([...p.C.S.found], ["remei"]); assert.equal(p.C.S.by.remei.state, "greet"); p.run(60, () => p.C.S.by.remei.state === "gate"); assert.equal(p.C.S.by.remei.state, "gate");
});
test("arrows and pointer: turn, walk, pick a figure, stop at walls", () => {
  const p = boot(), S = p.C.S, h = S.head; p.key("ArrowRight"); p.run(.5); p.key("ArrowRight", "keyup"); assert.ok(S.head > h + .3); const a = S.head; p.run(.5); assert.ok(Math.abs(S.head - a) < .3);
  const b = p.tree().find((e) => e.dataset.walk === "on"), z = [S.x, S.z]; b.focus(); p.key("Enter"); p.run(1); assert.ok(Math.hypot(S.x - z[0], S.z - z[1]) > .4, "Enter on a walk key is one step"); assert.equal(S.go, 0);
  Object.assign(S, { x: 2, z: 20.5, head: 0, pitch: 0 }); const { side, rise } = ROUND.bearing(S, S.by.remei), t = .25 / S.zoom; p.ids.eye.fire("pointerdown", { button: 0, clientX: 0, clientY: 0 }); p.ids.eye.fire("pointerup", { clientX: (1 + Math.tan(side) / (t * 2.4)) * 720, clientY: 45 + (1 - Math.tan(rise) / t) * 300 }); assert.equal(S.target, "remei");
  Object.assign(S, { x: 0, z: -8, head: 0, path: null, go: 1, lock: false }); for (let i = 0; i < 200; i++) ROUND.tick(S, 1 / 24); assert.ok(Math.hypot(S.x, S.z) > 5.9, "the roundabout stops the robot");
});
test("the night desk: camera, send, and back", () => {
  const p = boot(); p.key("F2"); assert.equal(p.C.view, "desk"); assert.equal(p.ids.desk.hidden, false); p.key("4"); p.run(.1); assert.match(p.ids.ahead.textContent, /Glasshouse/); p.key("Enter"); assert.equal(p.C.view, "eyes"); assert.ok(Math.abs(p.C.S.x + 21.8) < .1); assert.equal(p.document.activeElement, p.ids.act);
});
test("only what is alive is irregular, and heat alone is not enough", () => {
  const heat = (id, t, S = ROUND.make(0)) => { S.t = t; const T = S.by[id], b = PARK.bag(300); T.move(T, t); T.draw(b, T, t); return b; }, same = (id, period) => { const a = heat(id, 5.3), b = heat(id, 5.3 + period); let far = 0; for (const s of PARK.SHAPES) for (let i = 0; i < a.n[s] * PARK.SIZE; i++) far = Math.max(far, Math.abs(a.data[s][i] - b.data[s][i])); return far < 1e-3; };
  assert.ok(same("sweeper", 12)); assert.ok(same("vendor", 4)); assert.ok(same("audience", 2.5)); for (const id of ["remei", "nil", "tomeu", "aniol", "berta"]) for (const s of [2.5, 4, 12]) assert.ok(!same(id, s), `${id} does not repeat`);
  const hottest = (id) => { const b = heat(id, 1); return Math.max(...PARK.SHAPES.flatMap((s) => [...Array(b.n[s])].map((_, i) => b.data[s][i * PARK.SIZE + 16]))); }; assert.equal(hottest("audience"), hottest("tomeu")); assert.equal(hottest("bonfire"), 1);
  assert.deepEqual(Object.keys(ROUND.make(0).book).sort(), Object.keys(TEXTS.things).sort());
});
test("every place can be reached, on five evenings, and the big key passes by all of them", () => {
  for (let n = 0; n < 5; n++) { const S = ROUND.make(n), met = new Set(); assert.ok(S.seat < 8 && S.horse < 8); for (const T of S.things) { const at = T.stand(), w = ROUND.way(S.x, S.z, ...at); assert.ok(w.length, T.id); const [x, z] = w.at(-1); assert.ok(Math.hypot(x - T.x, z - T.z) < (T.near || ROUND.NEAR), `${T.id} on evening ${n}: ${Math.hypot(x - T.x, z - T.z)}`); } for (let i = 0; i < 14; i++) { ROUND.next(S); met.add(S.target); } assert.equal(met.size, 14); }
  const S = ROUND.make(0); for (const T of S.things) if (T.id !== "heron") S.book[T.id].done = true; ROUND.face(S, "heron"); ROUND.next(S); assert.equal(S.says, TEXTS.last);
});
test("the numbers of the stills", () => {
  assert.equal(EYE.columns(2.4), 93); assert.equal(EYE.TALL, 33); assert.ok(EYE.CELL[0] < EYE.CELL[1]); assert.ok(EYE.columns(1.25) < 50 && EYE.columns(1.25) > 40, "a narrow picture has fewer blocks, not smaller ones"); assert.ok(EYE.RAMP[0][0] > .2 && EYE.RAMP.at(-1)[1] > .75);
  const m = ROOM.onto(320, 240, ROOM.SCREENS[0]), at = (x, y) => { const w = m[3] * x + m[7] * y + 1; return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w]; }; [[0, 0], [320, 0], [320, 240], [0, 240]].forEach((c, i) => at(...c).forEach((v, k) => assert.ok(Math.abs(v - ROOM.SCREENS[0][i][k]) < 1e-6)));
});
test("less motion: the page starts and can be used; no protected name; no address of another host", () => {
  const p = boot({ reduced: true }); p.key("Enter"); p.run(1); assert.equal(p.C.S.target, "remei"); assert.equal(p.ids.sound.getAttribute("aria-pressed"), "false");
  const words = html.replace(/href="\.\.\/docs\/[^"]*"/, "") + read("texts.js") + read("room.js").replace(/^\/\*[\s\S]*?\*\//, ""); assert.doesNotMatch(words, /westworld|delos|gunslinger|futureworld|medieval|roman world|brynner|blane|\bmgm\b|crichton|\bmartin\b/i); for (const f of [...FILES, "index.html", "style.css"]) assert.doesNotMatch(read(f), /https?:\/\//);
});
let bad = 0; for (const [n, f] of tests) try { f(); console.log("ok   " + n); } catch (e) { bad++; console.log("FAIL " + n + "\n" + e.stack.split("\n").slice(0, 6).join("\n")); } process.exitCode = bad ? 1 : 0;
