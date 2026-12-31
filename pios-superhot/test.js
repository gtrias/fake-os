"use strict";
/* DRAWER: the rules, the disk, the whole story by its keys, and what must not be in the files.
   The page itself is used in Chrome, by keyboard and by finger, in capture.js (story, phone, calm, flash).
   Run: node pios-superhot/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const CORE = require("./core.js"), FONT = require("./font.js"), { solve } = require("./capture.solve.js");
const { STEP, WALLS, PAPERS, TALKS, PACE, Spider, Lamps } = CORE, read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");

/* ---- the spider: nothing moves unless she does ---- */
{
  const wall = { say: [], rows: ["WWWWWW", "......", "..#...", "......", "...S.."], rain: [[2, 8, 1, 0], [3, 4, 2, 0]] }, g = new Spider(wall);
  assert.deepStrictEqual(g.wet, [2, 5], "under a ledge it is dry"); assert.deepStrictEqual([g.drops(0), g.drops(1)], [[0], [0, 4]]);
  assert.ok(!g.move("D") && g.t === 0, "against the edge no time passes"); assert.ok(g.move("L")); assert.strictEqual(g.t, 1); assert.deepStrictEqual(g.drops(1), [2], "each step the water falls");
  g.move("U"); assert.ok(!g.move("U") && g.t === 2, "a ledge is solid"); g.move("."); g.move("R"); assert.ok(g.hit, "water that goes through her place washes her down"); assert.ok(!g.move("L")); assert.strictEqual(g.falls, 1);
  g.reset(); assert.deepStrictEqual([g.x, g.y, g.t, g.hit], [3, 4, 0, false]); g.move("."); assert.ok(g.hit, "to wait is a step too");
}
for (const [n, wall] of WALLS.entries()) {
  assert.ok(wall.rows.every((r) => r.length === 34) && wall.rows.length === 18); const way = solve(wall); assert.ok(way, `wall ${n + 1} can be climbed`); assert.ok(way.length < 100);
  const g = new Spider(wall); for (const d of way) { assert.ok(!g.done); g.move(d); assert.ok(!g.hit); } assert.ok(g.done && !g.left.includes(true), `wall ${n + 1}: all the moths and the window`);
  const seen = new Spider(wall); for (let i = 0; i < 24; i++) seen.t++; assert.deepStrictEqual(wall.rain.map((_, i) => seen.drops(i)), wall.rain.map((_, i) => g.drops(i, 0)), "the rain repeats every 24 steps");
}
assert.ok(solve(WALLS[0]).length < solve(WALLS[1]).length && solve(WALLS[1]).length < solve(WALLS[2]).length, "each wall is longer");

/* ---- lamps can always be put out ---- */
for (let s = 1; s < 60; s++) { const l = new Lamps(CORE.random(s), 1 + s % 9); assert.ok(!l.done); for (const i of l.key) l.press(i); assert.ok(l.done || l.key.length === 0 || l.on.filter(Boolean).length === 5); }
{ const l = new Lamps(CORE.random(3), 1); l.on.fill(false); l.on[0] = true; l.press(0); assert.deepStrictEqual(l.on.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), [1, 5], "a lamp in the corner turns two others"); }

/* ---- the disk: everything opens something, and the word can be found ---- */
for (let s = 0; s <= 7; s++) for (const dir of ["", "LETTERS", "PICTURES", "GAMES", "CELLAR"]) for (const f of CORE.list(dir, s)) if (f) { assert.ok(f.name.length <= 12 && f.open, f.name); if (f.open[0] === "paper") assert.ok(PAPERS[f.open[1]]); }
const names = (dir, s) => CORE.list(dir, s).filter(Boolean).map((f) => f.name), open = (dir, name, s) => CORE.list(dir, s).find((f) => f?.name === name)?.open[0];
assert.strictEqual(names("", 1)[0], "spider.exe"); assert.ok(!names("", 0).includes("spider.exe") && !names("", 3).includes("spider.exe"));
assert.deepStrictEqual([0, 3, 4].map((s) => open("", "CELLAR", s)), ["shut", "lock", "files"]); assert.deepStrictEqual([4, 6].map((s) => open("CELLAR", "last.txt", s)), ["shut", "paper"]);
assert.ok(CORE.says(" magpie ") && CORE.says("MAGPIE") && !CORE.says("") && !CORE.says("magpies")); assert.ok(PAPERS["1988-02.txt"].join(" ").includes("picture"), "the letter leads to the picture"); assert.ok(read("pictures.js").includes("M A G P I E"), "and the picture has the word");
for (let s = 0; s <= 7; s++) assert.ok(CORE.note(s).text, "there is always a note that says what to do");
const everything = [...Object.values(PAPERS).flat(), ...TALKS.flat().map((m) => m[1])].join(""); for (const c of new Set(everything)) assert.ok(FONT[c], `no glyph for ${c}`);
for (const g of Object.values(FONT)) assert.ok(g.length === 16 && g.every((r) => r >= 0 && r < 256));

/* ---- times: measured ones as measured, and no more than three flashes a second ---- */
assert.deepStrictEqual([PACE.start, PACE.friend, PACE.keeper, PACE.on, PACE.off], [40, 32, 15, .22, .42]); assert.ok(PACE.words.every((t) => t >= .8 && t <= 1), "about a second for each word");

/* ---- the page, on a stand-in for the browser: a whole visit with keys only ---- */
function page({ calm = false, store = new Map() } = {}) {
  const heard = {}, nothing = new Proxy(() => nothing, { get: (_, k) => (k === "canvas" ? { width: 100, height: 100 } : k === Symbol.toPrimitive ? () => 0 : nothing), set: () => true, apply: () => nothing });
  class El { constructor(id = "", tag = "div") { this.id = id; this.tag = tag; this.style = { setProperty() {} }; this.classList = { toggle() {} }; this.on = {}; this.value = ""; this.hidden = false; this.clientWidth = 1366; this.attr = {}; }
    getContext() { return Object.assign(Object.create(nothing), { canvas: this }); } getBoundingClientRect() { return { x: 0, y: 0, width: 1366, height: 700 }; } addEventListener(t, f) { this.on[t] = f; } focus() { document.activeElement = this; } setAttribute(k, v) { this.attr[k] = v; } }
  const els = {}, document = { body: new El("body"), documentElement: new El(), getElementById: (id) => (els[id] ??= new El(id)), querySelector: () => new El(), createElement: (t) => { const e = new El("", t); e.getContext = () => { const c = new Proxy({}, { get: (_, k) => (k === "canvas" ? e : typeof k === "string" ? () => ({ addColorStop() {} }) : undefined), set: () => true }); return c; }; return e; } }; document.activeElement = document.body;
  document.getElementById("screen").getContext = document.createElement("canvas").getContext;
  const w = { document, console, Math, Date, JSON, addEventListener: (t, f) => { heard[t] = f; }, matchMedia: () => ({ matches: calm, addEventListener() {} }), devicePixelRatio: 1, requestAnimationFrame() {}, ResizeObserver: class { observe() {} }, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) } }; w.window = w; vm.createContext(w);
  vm.runInContext(["font.js", "core.js", "pictures.js", "screen.js", "app.js"].map(read).join("\n"), w, { filename: "drawer.js" });
  const press = (key, more = {}) => { let stopped = false; heard.keydown({ key, preventDefault() { stopped = true; }, ...more }); return stopped; };
  return { A: w.DRAWER, document, els, press, store, click: (id) => els[id].on.click({}) };
}
{
  const p = page(), { A, document, press } = p, name = () => A.view.name, until = (f, most = 60) => { for (let t = 0; t < most && !f(); t += .1) A.run(.1); assert.ok(f(), String(f)); };
  assert.strictEqual(document.activeElement.id, "screen", "a fresh visit: the keyboard is in the machine");
  assert.ok(!press("Tab"), "Tab is left alone: it goes on to what follows the screen"); assert.ok(!press("F5") && !press("r", { ctrlKey: true }), "and so are the keys of the browser");
  assert.ok(press("Enter")); press("Enter"); assert.strictEqual(name(), "files"); assert.strictEqual(document.activeElement.id, "screen");
  A.run(1.5); assert.ok(A.view.call, "somebody calls"); assert.ok(A.text().includes("SOMEBODY IS ON THE LINE")); press("Enter"); assert.strictEqual(name(), "line");
  const talk = () => { for (let i = 0; i < 4000 && name() === "line"; i++) { const v = A.view, m = v.script[v.i]; if (m?.[0] === "y") press(v.typed >= m[1].length ? "Enter" : "g"); else A.run(.1); } assert.notStrictEqual(name(), "line"); };
  until(() => A.view.script[A.view.i][0] === "y"); press("g"); assert.ok(A.text().includes("ANY─KEY")); const half = A.view.typed; press("Enter"); assert.ok(name() === "line" && A.view.typed > half, "Enter does not send half a message");
  talk(); assert.strictEqual(A.saved().step, STEP.SPIDER); assert.strictEqual(A.view.list()[A.view.at].name, "spider.exe", "the file is there, chosen");
  const KEY = { U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight", ".": " " }, climb = (n) => { until(() => name() === "spider"); assert.strictEqual(A.view.n, n); for (const d of solve(WALLS[n])) press(KEY[d]); assert.strictEqual(name(), "words"); };
  press("Enter"); assert.strictEqual(name(), "cut"); A.run(3); assert.ok(/█/.test(A.text()), "static"); until(() => name() === "spider");
  { const before = A.text(); A.run(5); assert.strictEqual(A.text(), before, "five seconds without a key: not one drop moves"); }
  climb(0); assert.ok(A.saved().best[0] === solve(WALLS[0]).length); until(() => name() === "cut"); until(() => name() === "line"); assert.ok(A.view.script[0][0] === "k", "somebody else is on the line"); talk();
  assert.strictEqual(A.saved().step, STEP.SHUT); assert.strictEqual(A.view.list()[A.view.at].name, "CELLAR"); press("Enter"); assert.strictEqual(name(), "lock"); assert.strictEqual(document.activeElement.id, "word");
  p.els.word.value = "mar"; press("Enter"); assert.strictEqual(name(), "noise"); until(() => name() === "lock"); assert.ok(A.text().includes("PICTURES")); p.els.word.value = "Magpie"; press("Enter"); assert.strictEqual(A.saved().step, STEP.CELLAR); assert.strictEqual(document.activeElement.id, "screen", "the keyboard comes back to the machine");
  press("Enter"); climb(1); climb(2); until(() => name() === "line");
  until(() => A.view.script[A.view.i]?.[2] === "pulls" || (A.view.script[A.view.i]?.[0] === "y" && (press(A.view.typed >= A.view.script[A.view.i][1].length ? "Enter" : "g"), false)));
  for (let i = 0; i < 10; i++) press("g"); const top = A.view.typed; A.run(12); assert.ok(A.view.typed < top && A.view.typed >= top - 6, "the keeper takes some letters back, never all"); talk();
  assert.strictEqual(A.saved().step, STEP.LETTER); press("Enter"); press("x"); A.paint(); assert.ok(A.text().includes("Ofelia")); press("Enter"); assert.strictEqual(A.saved().step, STEP.OPEN, "every drawer is open");
  assert.strictEqual(page({ store: p.store }).A.saved().step, STEP.OPEN, "the place in the story stays"); p.click("again"); assert.strictEqual(A.saved().step, 0); assert.strictEqual(name(), "boot"); assert.strictEqual(document.activeElement.id, "screen");
  p.store.set("drawer", "{broken"); assert.strictEqual(page({ store: p.store }).A.saved().step, 0);
  A.at(3); A.files("SETUP", "Glow"); press("ArrowLeft"); assert.strictEqual(A.saved().glow, .9); press("ArrowRight"); press("Escape"); assert.strictEqual(A.view.path, "");
  for (const [dir, s] of [["LETTERS", 3], ["PICTURES", 3], ["GAMES", 6]]) for (const f of names(dir, s).filter((x) => x !== "/..")) { A.at(s); A.files(dir, f); press("Enter"); A.run(.2); press("Escape"); if (name() !== "files") { press("Escape"); } assert.strictEqual(name(), "files", `${f} opens and closes`); }
  // Hold on to the machine: every place of the glass goes back to its own cell.
  for (const [c, r] of [[0, 0], [63, 0], [31, 11], [5, 20], [63, 23]]) { const q = A.tube.bend(c + .5 - 32, r + .5 - 12); assert.deepStrictEqual([...A.tube.cell(...q)], [c, r]); }
}
{ // Reduced motion: no static, no ring, and both words at once, still.
  const { A, press } = page({ calm: true }); assert.strictEqual(A.view.name, "boot"); A.run(.1); assert.ok(A.view.t >= 7.2); A.at(1); A.files("", "spider.exe"); press("Enter"); A.run(.5); assert.ok(!/[█▓▒]/.test(A.text())); A.run(1.5); assert.strictEqual(A.view.name, "spider");
  for (const d of solve(WALLS[0])) press({ U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight", ".": " " }[d]); A.run(1); assert.strictEqual(A.view.kind, "both");
}

/* ---- the page's own order for the keyboard, and what must not be there ---- */
const html = read("index.html"), after = html.slice(html.indexOf('id="screen"')); assert.ok(html.indexOf('class="site-bar"') < html.indexOf('id="screen"')); assert.ok(!/<a /.test(after), "no link after the screen: Tab and Enter stay in the tribute");
const own = (html.replace(/<a href="\.\.\/docs[^>]*>/, "") + ["style.css", "app.js", "core.js", "font.js", "pictures.js", "screen.js"].map(read).join("\n")).replace(/docs\/pios-superhot\.md/g, "");
for (const no of [/super\s*hot/i, /\bpi\s?os\b/i, /omni/i, /guru/i, /file commander/i, /hot\s?switch/i, /mind control/i, /tree dude/i, /readme/i, /replays/i, /\w\.art\b/, /the core\b/i, /TRANSFER.MESSAGE/i, /INCOMING/i, /CHAT ENDED/i, /UPLOADING/i, /UP-FOL/, />FOLDER</, /--FILE->/, /"SUPER"|"HOT"/]) assert.ok(!no.test(own), `not ours: ${no}`);
assert.ok(!/https?:\/\//.test(own), "no requests outside"); assert.ok(!systems().some((s) => s.homage === "DRAWER" && s.slug !== "pios-superhot"), "the name is new");
function systems() { return fs.readFileSync(path.join(__dirname, "../systems.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)); }
console.log("pios-superhot: ok");
