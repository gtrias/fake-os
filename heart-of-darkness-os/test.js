"use strict";
/* NEST: the machine without its picture, a whole visit on a stand-in for the browser, the keyboard on a fresh
   visit, and what must not be in the files. The page is used in Chrome, by keyboard and by finger, in capture.js.
   Run: node heart-of-darkness-os/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const N = require("./core.js"), F = require("./font.js"), G = require("./geo.js"), T = require("./things.js"), read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const words = (r) => r.out.map((o) => (typeof o === "string" ? o : o.text ?? o.item ?? o.big ?? o.pic ?? `${o.k} ${o.v}`)).join("\n"), ask = (s, l, o) => words(N.enter(s, l, o));

/* ---- the goal: six things, the spark, the check ---- */
{
  const s = N.fresh(); assert.match(ask(s, "check"), /empty/); assert.match(ask(s, "ship"), /not fly yet/); assert.strictEqual(N.enter(s, "ship").act, undefined);
  for (const id of ["fan", "candle", "wool", "umbrella", "vane", "turnip"]) assert.ok(N.pick(s, id)); assert.ok(!N.pick(s, "clock"), "six boxes, no more"); assert.ok(!N.pick(s, "fan"), "and not twice"); assert.ok(!N.pick(N.fresh(), "constructor"));
  N.load(s); s.spark = true; assert.match(ask(s, "check"), /candle\?/); assert.match(ask(s, "check"), /the wind will eat it/); assert.ok(!s.passed); assert.match(ask(s, "hint"), /wind will eat it/);
  s.pack = []; for (const n of N.NEEDS) N.pick(s, n.good); N.load(s); s.spark = false; assert.match(ask(s, "check"), /spark is in the cupboard/); assert.ok(!s.passed, "not without the spark");
  s.spark = true; assert.match(ask(s, "check"), /READY/); assert.ok(s.passed); assert.strictEqual(N.enter(s, "ship").act, "ship"); N.load(s); assert.ok(!s.passed, "a new load has to pass again");
  for (const n of N.NEEDS) { const two = N.ORDER.filter((id) => N.THINGS[id].need === n.id); assert.strictEqual(two.length, 2); assert.ok(N.THINGS[two.find((id) => id !== n.good)].no, "the wrong one says why"); assert.ok(N.FILES.ship.includes(n.ask), "the list of Quim asks for " + n.ask); }
  assert.deepStrictEqual([...N.ORDER].sort(), [...T.IDS].sort(), "every thing has its wires");
}
/* every hint, followed, reaches the ship */
{
  const s = N.fresh(); let n = 0, flew = false;
  while (!flew && n++ < 12) { const h = N.hint(s).join(" "); if (/type {3}things/.test(h)) { s.pack = N.NEEDS.map((x) => x.good); N.load(s); } else if (/friend/.test(h)) N.enter(s, "friend Anna"); else if (/cupboard/.test(h)) { assert.ok(s.name); s.spark = true; } else if (/check/.test(h)) N.enter(s, "check"); else flew = N.enter(s, "ship").act === "ship"; }
  assert.ok(flew && n < 8); assert.deepStrictEqual(N.steps(s).map((x) => x[1]), [true, true, true, false]);
}
/* ---- a machine that answers ---- */
{
  const s = N.fresh(); for (const [w] of N.WORDS) if (w !== "restart") assert.ok(N.enter(N.fresh(), w).out.length + (N.enter(N.fresh(), w).act ? 1 : 0), `${w}: silence`);
  assert.match(ask(s, "xyzzy"), /do not know "xyzzy"/); assert.match(ask(s, "xyzzy"), /teach xyzzy = /); assert.match(ask(s, "chekc"), /check/); assert.match(ask(s, "setings"), /settings/); for (const l of ["constructor", "__proto__", "toString", "hasOwnProperty"]) assert.match(ask(N.fresh(), l), /do not know/);
  ask(s, "teach pirate = where is my parrot"); assert.strictEqual(ask(s, "Pirate"), "where is my parrot"); assert.match(ask(s, "teach look = no"), /already/); ask(s, "erase pirate"); assert.match(ask(s, "pirate"), /do not know/);
  ask(s, "write poem"); ask(s, "the moon is a biscuit"); ask(s, "."); assert.strictEqual(ask(s, "read poem"), "the moon is a biscuit"); assert.match(ask(s, "look"), /poem/); assert.match(ask(s, "write ship"), /quim's/); assert.match(ask(s, "erase fig"), /quim's/); ask(s, "write paper"); for (let i = 0; i < 9; i++) ask(s, "line " + i); assert.strictEqual(s.writing, null, "a paper has nine lines"); ask(s, "erase poem"); assert.match(ask(s, "read poem"), /no file|paper/);
  for (const [q, a] of [["2+2", "4"], ["sum 12 * 3", "36"], ["sum (4 + 5) / 2", "4.5"], ["7 x 6 =", "42"], ["-3 - -3", "0"], ["sum 1/0", "too much"]]) assert.ok(ask(s, q).includes(a), `${q}: ${ask(s, q)}`); assert.match(ask(s, "sum process.exit()"), /i can do/); assert.strictEqual(N.sum("(2"), null);
  ask(s, "guess", { random: () => .41 }); assert.strictEqual(ask(s, "10"), "more."); assert.strictEqual(ask(s, "90"), "less."); assert.match(ask(s, "42"), /yes! 42/); assert.strictEqual(s.game, null);
  assert.match(ask(s, "secret pie"), /not pie/); assert.match(ask(s, "secret string"), /afraid of the dark/); assert.match(ask(s, "read secret"), /afraid of the dark/); assert.match(ask(s, "go to the cupboard") || N.enter(s, "go to the cupboard").act, /cupboard/); assert.match(ask(s, "time", { now: new Date(2026, 5, 1, 23, 5) }), /23:05.*bed/);
  assert.strictEqual(N.enter(s, "restart").act, undefined, "it asks first"); assert.strictEqual(N.enter(s, "restart yes").act, "restart"); assert.strictEqual(N.complete(s, "thi"), "things"); assert.strictEqual(N.complete(s, "read ma"), null, "machine or map"); assert.strictEqual(N.complete(s, "read mac"), "read machine"); assert.strictEqual(N.complete(s, ""), null);
  ask(s, "friend <b>Anna-Maria Lluïsa</b>"); assert.ok(s.name.length <= 12 && !/[<>]/.test(s.name));
}
/* ---- what is kept, and what is broken in what is kept ---- */
{
  const s = N.fresh(); s.pack = N.NEEDS.map((x) => x.good); N.load(s); s.spark = true; N.enter(s, "check"); N.enter(s, "friend Bo"); N.turnSetting(s, "wind"); const back = N.restore(JSON.stringify(s)); assert.ok(back.passed && back.name === "Bo" && back.set.wind === "gale");
  for (const bad of ["", "{", "null", "[]", '{"v":1,"pack":["__proto__"],"set":{"wind":"constructor"},"passed":true,"notes":5}', '{"v":1,"loaded":"fan","taught":{"a":7}}', '{"v":9}']) { const r = N.restore(bad); assert.deepStrictEqual([r.pack, r.loaded, r.passed, r.set.wind], [[], [], false, "breeze"], bad); }
}
/* ---- the flight: it can always be finished, in every wind and with both controls ---- */
{
  for (const wind of ["calm", "breeze", "gale"]) for (const control of ["plain", "kite"]) for (const seed of [0, 1.5, 3, 5]) {
    const f = N.flight({ wind, control }, seed), k = control === "kite" ? -1 : 1; let n = 0; while (!f.there && n++ < 60 * 90) N.fly(f, 1 / 60, { dx: Math.abs(f.x) > .1 ? k * Math.sign(f.x) : 0, dy: Math.abs(f.y) > .1 ? k * Math.sign(f.y) : 0 }); assert.ok(f.there, `${wind} ${control} ${seed}`); assert.ok(f.t > 14 && f.t < 60, `${f.t} s`);
  }
  const f = N.flight({ wind: "gale", control: "plain" }); for (let i = 0; i < 6000; i++) N.fly(f, 1 / 60); assert.ok(!f.there && f.far <= 100 && Math.hypot(f.x, f.y) <= 1.001, "without a pilot she does not get there, and nothing is lost"); const s = N.land(N.fresh(), { t: 31.4 }); assert.ok(s.done && s.trip === 31); assert.match(ask(s, "read log"), /31 seconds/);
}
/* ---- letters and solids ---- */
{
  const text = [...Object.values(N.FILES).filter((f) => typeof f === "string"), ...Object.values(N.THINGS).flatMap((t) => [t.name, t.note, t.no ?? ""]), ...N.WORDS.flatMap((w) => w.slice(0, 2)), ...Object.values(N.SETTINGS).flat(2)].join(""); for (const c of text) assert.ok(c === " " || c === "\n" || F.GLYPHS[c], `no letter for ${JSON.stringify(c)}`);
  for (const [n, f] of Object.entries(N.FILES)) if (typeof f === "string") { const l = F.wrap(f, 596); assert.ok(l.every((x) => F.measure(x) <= 596)); assert.ok(l.length <= 9, `${n} is one page: ${l.length} lines`); } assert.ok(F.wrap("m".repeat(200), 596).length > 1, "a long word is cut");
  for (const id of T.IDS) for (const f of T.solid(id)) { const n = G.flat(f.p); assert.ok(f.p.flat().every(Number.isFinite)); assert.ok(f.n.reduce((k, v) => k + v[0] * n[0] + v[1] * n[1] + v[2] * n[2], 0) > 0, `${id}: a face looks inwards`); } const bent = G.face([[0, 0, 0], [4, 0, 0], [4, 4, 0], [2, 1, 0], [0, 4, 0]]); assert.strictEqual(G.triangles(bent).length, 3, "bent outlines are cut into ears");
}
/* ---- the page, on a stand-in for the browser ---- */
const HTML = read("index.html");
function page({ calm = false, kept = null } = {}) {
  const noop = () => {}, ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k.startsWith?.("create") ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => ((t[k] = v), true) }), all = [], byId = {}, listen = {}, store = new Map(kept ? [["nest-house", kept]] : []);
  class El {
    constructor(tag, at = {}) { Object.assign(this, { tag, id: at.id ?? "", attrs: at, childNodes: [], hidden: "hidden" in at, on: {}, style: {}, dataset: {}, value: "", clientWidth: 960, clientHeight: 540, _t: "" }); for (const k in at) if (k.startsWith("data-")) this.dataset[k.slice(5)] = at[k]; }
    get textContent() { return this._t + this.childNodes.map((c) => c.textContent).join(""); } set textContent(t) { this._t = t; this.childNodes = []; }
    get firstChild() { return this.childNodes[0]; } append(...c) { for (const x of c) { x.up = this; this.childNodes.push(x); } } replaceChildren(...c) { this._t = ""; this.childNodes = []; this.append(...c); } remove() { this.up.childNodes.splice(this.up.childNodes.indexOf(this), 1); } contains(e) { for (; e; e = e.up) if (e === this) return true; return false; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } addEventListener(k, f) { (this.on[k] ??= []).push(f); } getContext(k) { return k === "2d" ? ctx : null; } getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; } setPointerCapture() {}
    closest(q) { const hit = (e) => q.split(",").some((s) => { s = s.trim(); return s[0] === "." ? (e.attrs.class ?? "").split(" ").includes(s.slice(1)) : e.tag === s; }); for (let e = this; e; e = e.up) if (hit(e)) return e; return null; }
    focus() { for (let e = this; e; e = e.up) if (e.hidden) return; document.activeElement = this; for (const f of this.on.focus ?? []) f({ target: this }); } click(o = {}) { for (const f of this.on.click ?? []) f({ target: this, detail: 1, preventDefault: noop, ...o }); if (this.attrs.type === "submit") byId.ask.on.submit[0]({ preventDefault: noop }); }
  }
  const body = new El("body"), stack = [body]; for (const m of HTML.slice(HTML.indexOf("<body>") + 6).matchAll(/<!--[\s\S]*?-->|<(\/?)([a-z0-9]+)((?:[^>"]|"[^"]*")*)>|([^<]+)/g)) { const [, end, tag, rest, text] = m, top = stack[stack.length - 1]; if (text?.trim()) { top._t += text.trim(); continue; } if (!tag) continue; if (end) { stack.pop(); continue; } const at = {}; for (const [, k, v] of rest.matchAll(/([a-z-]+)(?:="([^"]*)")?/g)) at[k] = v ?? ""; const e = new El(tag, at); top.append(e); all.push(e); if (at.id) byId[at.id] = e; if (tag !== "input") stack.push(e); }
  const document = { body, activeElement: body, getElementById: (id) => { assert.ok(byId[id], `no #${id} in the page`); return byId[id]; }, createElement: (t) => new El(t), querySelectorAll: (q) => all.filter((e) => q.match(/^\[data-([a-z]+)\]$/)?.[1] in e.dataset), querySelector: (q) => { const [, k, v] = /^\[data-([a-z]+)="(.*)"\]$/.exec(q); return all.find((e) => e.dataset[k] === v); } };
  const w = { document, console, Math, JSON, Date, performance, setTimeout: (f) => f(), devicePixelRatio: 1, matchMedia: () => ({ matches: calm }), localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) }, requestAnimationFrame: noop, ResizeObserver: class { observe() {} }, addEventListener: (k, f) => (listen[k] ??= []).push(f) }; w.window = w.globalThis = w; vm.createContext(w);
  for (const [, f] of HTML.matchAll(/<script src="([^"]+)"/g)) vm.runInContext(read(f), w, { filename: f });
  const X = w.NEST, key = (k, more = {}) => { let stopped = false; const target = document.activeElement, e = { key: k, target, preventDefault() { stopped = true; }, ...more }; for (const f of listen.keydown) f(e); if (!stopped && target.tag === "button" && (k === "Enter" || k === " ")) target.click({ detail: 0 }); const now = document.activeElement; if (!stopped && now.tag === "input") { if (k === "Enter") byId.ask.on.submit[0]({ preventDefault: noop }); else if (k.length === 1) { now.value += k; for (const f of now.on.input) f({ target: now }); } } return stopped; }, up = (k) => { for (const f of listen.keyup) f({ key: k, target: document.activeElement, preventDefault: noop }); };
  return { X, w, document, byId, all, store, key, up, listen, type: (t) => { for (const c of t) key(c); key("Enter"); X.pass(9); } };
}
/* a fresh visit: the first Tab and the first Enter belong to the machine, not to the bar */
for (const calm of [false, true]) {
  const { X, document, byId, all, key } = page({ calm }); assert.strictEqual(document.activeElement, byId.line, "the keyboard begins on the line of the machine");
  assert.strictEqual(key("Tab"), false, "Tab is not caught"); const stops = all.filter((e) => ["a", "button", "input", "summary"].includes(e.tag)), next = stops[stops.indexOf(byId.line) + 1]; assert.ok(next.closest("main") && !next.closest(".site-bar"), "the next stop is in the tribute"); next.focus(); assert.strictEqual(document.activeElement, byId.go);
  byId.line.focus(); key("Enter"); assert.strictEqual(document.activeElement, byId.line); assert.strictEqual(X.M.scene, "boot"); X.pass(12); assert.ok(X.M.wait, "the start waits at (ENTER)"); assert.strictEqual(X.glass, "mission"); key("Enter"); X.pass(12); assert.strictEqual(X.M.scene, "console"); assert.ok(X.C.prompt); assert.strictEqual(document.activeElement, byId.line, "and the visitor can write"); assert.match(byId.log.textContent, /i am quim/);
}
/* measured times: the line opens in about 1 s, 9 letters a second, and the picture closes in 0.75 s */
{
  const { X, key } = page(); let t = 0, line = 0, open = 0, first = 0, last = 0; const go = () => { X.step(1 / 60); t += 1 / 60; }; while (t < 20 && !X.M.wait) { go(); if (!line && X.tube.open > 0) line = t; if (!open && X.tube.open === 1 && X.tube.wash < .02) open = t; const row = X.C.rows[1]; if (row && X.C.shown > 1 && X.C.shown < 30) { first ||= t; last = t; } }
  assert.ok(open - line > .8 && open - line < 1.3, `opens in ${open - line} s`); const speed = 20 / (last - first); assert.ok(speed > 8 && speed < 10.5, `${speed} letters a second`); key("Enter"); X.pass(12); X.go("room"); t = 0; while (t < 3 && (X.tube.open || X.tube.dot)) go(); assert.ok(t > .6 && t < .9, `closes in ${t} s`);
}
/* what is typed while the machine writes is never lost */
{
  const write = (key, t) => { for (const c of t) key(c); key("Enter"); }, said = (p) => p.byId.log.childNodes.map((n) => n.textContent), echoes = (p) => said(p).filter((t) => t[0] === ">");
  for (const calm of [false, true]) for (const start of [0, .3, 1.5, 4, 9, 12]) { // two lines during the start, one during a long answer
    const p = page({ calm }), { X, key, byId } = p; X.pass(start); write(key, "help"); X.pass(.4); write(key, "dir"); for (let i = 0; i < 1800 && echoes(p).length < 1; i++) X.step(1 / 60); assert.deepStrictEqual(echoes(p), [">help"], `typed at ${start} s`);
    X.step(1 / 60); assert.ok(calm || X.C.rows[0].text === ">help", "the echo is on the glass"); write(key, "fig"); for (const c of "che") key(c); assert.strictEqual(byId.line.value, "che"); X.pass(20); assert.deepStrictEqual(echoes(p), [">help", ">dir", ">fig"]); const all = said(p); for (const [q, a] of [[">help", /restart/], [">dir", /diary/], [">fig", /over the quarry/]]) assert.match(all[all.indexOf(q) + 1], a, `${q} has its answer`);
    assert.ok(X.C.prompt && !X.C.more, "no page waits when somebody has gone on"); assert.strictEqual(byId.line.value, "che", "and the letters of the next line are still there"); write(key, "ck"); X.pass(6); assert.strictEqual(said(p).at(-1), "the ship is empty. type “things” to choose.");
  }
  const p = page(), { X, key, byId, document } = p; X.pass(12); key("Enter"); X.pass(14); write(key, "help"); X.pass(6); assert.ok(X.C.more); for (const c of "read fig") key(c); assert.ok(X.C.more, "a blank in a line does not turn the page"); key("Enter"); X.pass(6); assert.match(said(p).at(-1), /eats wool/); write(key, "room"); X.pass(6); key("F1"); assert.strictEqual(document.activeElement, byId.line, "the line is open while the camera comes"); write(key, "2+3"); X.pass(9); assert.match(said(p).at(-1), /5/);
  write(key, "write poem"); for (const l of ["one", "", "two", "."]) write(key, l); X.pass(9); assert.strictEqual(X.s.notes.poem, "one\n\ntwo"); write(key, "help"); write(key, "dir"); key("Escape"); X.pass(9); assert.strictEqual(echoes(p).at(-1), ">help", "Escape forgets the lines that wait");
}
/* the scale of the picture: one very slow picture lowers it, quick ones raise it, and it does not swing */
{
  const { X } = page(), p = X.scales.move, many = (n, cost) => { for (let i = 0; i < n; i++) { X.M.t += .05; X.judge(typeof cost === "function" ? cost(p.q) : cost, p); } }; many(1, 401); assert.ok(p.q < .75 && p.q > .5); many(1, 5000); assert.ok(p.q < .4); const low = p.q; many(5, 100); assert.strictEqual(p.q, low); many(2, 100); assert.ok(p.q < low, "six slow ones"); many(4000, 10); assert.strictEqual(p.q, 1);
  let turns = 0, was = p.q, down = true; many(6000, (q) => { if (q !== was) { const d = q < was; if (d !== down) turns++; down = d; was = q; } return 90 * q * q; }); assert.ok(90 * p.q * p.q <= 45 && turns <= 2, `${turns} turns`);
}
/* a whole visit, only with keys */
{
  const { X, document, byId, key, up, type, store } = page(), at = () => document.activeElement, wait = (s = 6) => X.pass(s); wait(14); key("Enter"); wait(14); type("read ship"); assert.match(byId.log.textContent, /something that pushes/); type("friend Anna"); type("things"); assert.strictEqual(X.M.scene, "things"); assert.strictEqual(at(), byId.pick);
  const get = (id) => { for (let i = 0; i < 12 && X.W.id !== id; i++) key("ArrowRight"); key("Enter"); wait(1); }; get("fan"); get("clock"); key("Backspace"); assert.deepStrictEqual([...X.s.pack], ["fan"]); for (const id of ["umbrella", "lantern", "vane", "rope", "carrot"]) get(id); assert.strictEqual(byId.pick.textContent, "Send the arm"); key("Enter"); wait(14); assert.strictEqual(X.M.scene, "console"); assert.strictEqual(X.s.loaded.length, 6); type("check"); assert.ok(!X.s.passed); assert.match(byId.log.textContent, /the spark: NOTHING/);
  type("room"); wait(); assert.strictEqual(X.M.scene, "room"); assert.strictEqual(at(), byId.open); key("ArrowRight"); wait(3); key("ArrowRight"); wait(3); assert.strictEqual(byId.open.textContent, "Cupboard"); key("Enter"); wait(3); assert.strictEqual(X.M.scene, "cupboard"); key("Enter"); wait(.5); up("Enter"); wait(2); assert.strictEqual(X.H.lid, 0, "too short"); key("Enter"); wait(5); up("Enter"); assert.strictEqual(X.H.lid, 1); key("Enter"); wait(6); assert.ok(X.s.spark); assert.strictEqual(X.M.scene, "room");
  key("F1"); wait(5); type("check"); assert.ok(X.s.passed); type("ship"); wait(5); assert.strictEqual(X.M.scene, "ship"); key("ArrowUp"); wait(1); assert.strictEqual(X.M.scene, "ship", "the lever is dead without the switches"); for (const k of "123") key(k); assert.ok(X.H.live); key("ArrowUp"); wait(4); assert.strictEqual(X.M.scene, "fly");
  const held = new Set(); for (let i = 0; i < 60 * 80 && !X.flight.there; i++) { const { x, y } = X.flight, want = [x > .1 ? "ArrowRight" : x < -.1 ? "ArrowLeft" : "", y > .1 ? "ArrowUp" : y < -.1 ? "ArrowDown" : ""]; for (const k of [...held]) if (!want.includes(k)) { up(k); held.delete(k); } for (const k of want) if (k && !held.has(k)) { key(k); held.add(k); } X.step(1 / 60); }
  assert.ok(X.s.done, "Fig is on board"); wait(14); assert.strictEqual(X.M.scene, "console"); assert.match(byId.log.textContent, /pilot: Anna/); assert.strictEqual(byId.list.childNodes.filter((l) => l.className === "done").length, 4); assert.ok(JSON.parse(store.get("nest-house")).done);
  type("settings"); assert.strictEqual(X.M.scene, "settings"); key("ArrowLeft"); key("Enter"); assert.strictEqual(X.s.set.control, "kite"); key("ArrowRight"); key("ArrowRight"); assert.strictEqual(X.s.set.sound, "off", "sound is off until somebody asks"); key("Enter"); assert.strictEqual(byId.sound.getAttribute("aria-pressed"), "true"); byId.sound.click(); assert.strictEqual(X.s.set.sound, "off"); key("ArrowDown"); key("Enter"); wait(4); assert.strictEqual(X.M.scene, "console");
  type("off"); wait(5); assert.strictEqual(X.M.scene, "off"); key("x"); wait(9); assert.strictEqual(X.M.scene, "console"); key("Escape"); wait(3); assert.strictEqual(X.M.scene, "room"); for (const k of ["F4", "F3", "F2", "F1"]) { key(k); wait(5); } assert.strictEqual(X.M.scene, "console");
  // every corner of the house in any order, and every key in it, without a crash
  let n = 5; const dice = (k) => (n = (n * 16807) % 2147483647) % k, KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", " ", "Escape", "Backspace", "1", "2", "3", "x", "F1", "F2", "F3", "F4"]; for (let i = 0; i < 1500; i++) { const k = KEYS[dice(KEYS.length)]; key(k); if (dice(3)) up(k); X.pass(dice(4) * .4); } key("F1"); up("Enter"); wait(20); assert.ok(["console", "boot"].includes(X.M.scene), X.M.scene);
}
/* ---- a homage: no name, text or sound of the game, nothing from outside, no frame ---- */
{
  const files = fs.readdirSync(__dirname).filter((f) => /\.(html|css|js)$/.test(f) && !["test.js", "capture.js"].includes(f)), code = files.map(read).join("\n").replaceAll("docs/heart-of-darkness-os.html", ""); const sheet = fs.existsSync(path.join(__dirname, "../sheets/heart-of-darkness-os.html"));
  for (const word of ["heart of darkness", "\\bandy\\b", "whisky", "amigo", "darkland", "prototype", "buddy", "v1wa", "defcon", "amazing studio", "infogrames", "interplay", "canyon", "vicious", "servant", "master of", "chahi", "broughton"]) assert.ok(!new RegExp(word, "i").test(code), `${word} is in the files`); assert.ok(!/https?:\/\/|url\(|@import|refs\//.test(code), "nothing from outside"); assert.ok(sheet === false || !/<img|refs\/|compare\//.test(read("../sheets/heart-of-darkness-os.html")), "the sheet shows no frame");
}
console.log("ok: things, machine, files, flight, letters, lines typed ahead, the scale of the picture, a whole visit with the keyboard, and the homage rules");
