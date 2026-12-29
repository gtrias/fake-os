"use strict";
/* Whole lessons with a stand-in for the browser, by the same keys and buttons as a visitor, on the tribute's own clock;
   then the rules, the binder and the triangles by themselves. No browser here: capture.js makes the real visits.
   Run: node ktane-bomb/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const FILES = ["lettering.js", "rules.js", "shapes.js", "scene.js", "room.js", "binder.js", "app.js"];
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), html = read("index.html"), code = Object.fromEntries(FILES.map((f) => [f, new vm.Script(read(f), { filename: f })]));

function boot({ reduced = true } = {}) {
  let active = null; const timers = [], frames = [], heard = {}, page = new Set();
  class El {
    constructor(tag) { this.tag = tag.toLowerCase(); this.attrs = {}; this.children = []; this.parent = null; this.on = {}; this.words = ""; this.style = { setProperty() {} }; const attrs = this.attrs; this.dataset = new Proxy({}, { get: (_, k) => attrs[`data-${k}`], set: (_, k, v) => { attrs[`data-${k}`] = String(v); return true; } }); }
    get id() { return this.attrs.id; } get className() { return this.attrs.class || ""; } set className(v) { this.attrs.class = v; } set type(v) { this.attrs.type = v; } get tabIndex() { return +(this.attrs.tabindex ?? 0); }
    get classList() { const e = this; return { add(c) { e.className += ` ${c}`; }, toggle(c, on) { const l = new Set(e.className.split(" ").filter(Boolean)); if (on) l.add(c); else l.delete(c); e.className = [...l].join(" "); } }; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; }
    get hidden() { return "hidden" in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; }
    all(out = []) { for (const k of this.children) { out.push(k); k.all(out); } return out; } contains(e) { for (let p = e; p; p = p.parent) if (p === this) return true; return false; }
    remove() { if (this.parent) { if (this.contains(active)) active = null; this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; } }
    insertBefore(e, ref) { if (e.contains(active)) active = null; if (e.parent) e.parent.children = e.parent.children.filter((c) => c !== e); const i = ref ? this.children.indexOf(ref) : this.children.length; this.children.splice(i, 0, e); e.parent = this; } append(...l) { for (const e of l) this.insertBefore(e, null); }
    get innerHTML() { return this.html || ""; } set innerHTML(t) { this.html = t; if (this.children.some((c) => c.contains(active))) active = null; this.children = []; this.words = ""; parse(this, t); }
    get textContent() { return this.words + this.children.map((c) => c.textContent).join(""); } set textContent(t) { this.children = []; this.words = String(t); }
    querySelectorAll(sel) { const [, k, v] = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(sel) || [], c = /^\.([\w-]+)$/.exec(sel)?.[1]; assert.ok(k || c, `the stand-in does not know ${sel}`); return this.all().filter((e) => (c ? e.className.split(" ").includes(c) : k in e.attrs && (v === undefined || e.attrs[k] === v))); } querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    closest(sel) { for (let p = this; p; p = p.parent) if (sel === ".site-bar" ? p.className.includes("site-bar") : "data-key" in p.attrs) return p; return null; }
    addEventListener(t, f) { (this.on[t] ||= []).push(f); } fire(t, more = {}) { const e = { target: this, preventDefault() {}, ...more }; for (let p = this; p; p = p.parent) for (const f of p.on[t] || []) f(e); }
    click() { this.fire("click"); } focus() { if (!seen(this)) return; active = this; this.fire("focusin"); }
    getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; } getContext(kind) { return kind === "webgl" ? null : this.ctx ||= new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); }
  }
  const seen = (e) => { for (let p = e; p; p = p.parent) if ("hidden" in p.attrs) return false; return true; };
  const VOID = new Set(["br", "link", "meta", "input", "img", "circle", "path", "rect"]);
  function parse(root, text) { const stack = [root]; for (const [, close, tag, rest, words] of text.replace(/<!--[\s\S]*?-->|<!doctype[^>]*>/gi, "").matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|[^>"])*)>|([^<]+)/g)) { const top = stack.at(-1); if (words !== undefined) { const t = new El("#text"); t.words = words.replace(/\s+/g, " "); t.parent = top; top.children.push(t); } else if (close) { if (stack.length > 1) stack.pop(); } else { const e = new El(tag); for (const [, k, v] of rest.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) e.attrs[k] = v ?? ""; e.parent = top; top.children.push(e); if (!VOID.has(tag) && !rest.endsWith("/")) stack.push(e); } } }
  const root = new El("html"); parse(root, html.slice(html.indexOf("<body>"), html.indexOf("<script"))); const body = root.children[0];
  const document = { body, documentElement: root, hidden: false, createElement: (t) => new El(t), getElementById: (id) => root.all().find((e) => e.attrs.id === id) || null, addEventListener: (t, f) => (heard[t] ||= []).push(f), get activeElement() { return active || body; } };
  const box = { document, console, performance: { now: () => 0 }, setTimeout: (f) => timers.push(f), clearTimeout() {}, requestAnimationFrame: (f) => frames.push(f), cancelAnimationFrame() {}, Path2D: class {} };
  box.window = { devicePixelRatio: 1, matchMedia: (q) => ({ matches: q.includes("motion") && reduced, addEventListener() {} }), addEventListener() {} };
  vm.createContext(box); for (const f of FILES) code[f].runInContext(box);
  const T = box.window.SIXBAY, first = document.activeElement, get = (n) => vm.runInContext(n, box); T.hold();
  const p = {
    T, S: T.S, get P() { return T.P; }, first, document, body, R: get("RULES"), B: get("BINDER"), H: get("SHAPES"), get focus() { return document.activeElement.dataset.key ?? document.activeElement.tag; }, said: () => document.getElementById("said").textContent, by: (k) => T.find(k), report: () => document.getElementById("report").textContent,
    key(key) { let stop = false; for (const f of heard.keydown) f({ key, preventDefault() { stop = true; } }); if (!stop && (key === "Enter" || key === " ") && document.activeElement.tag === "button") document.activeElement.click(); assert.notEqual(document.activeElement, body, `the focus is not lost after ${key}`); return p; },
    /* Tab as the browser does it: the next control in the order of the page. */
    tab() { const l = body.all().filter((e) => (e.tag === "button" || e.tag === "a") && e.tabIndex >= 0 && seen(e)); (l[l.indexOf(document.activeElement) + 1] || l[0]).focus(); return document.activeElement; },
    /* A right answer in a bay, by buttons. */
    solve(m) { const { charge, bay } = T.P, want = p.R.right(charge, m), b = bay[m], go = (n) => { const e = T.find(`hand-${n}`); assert.ok(e, `${m} has the button ${n}`); e.focus(); e.click(); }, round = (to, n) => { for (let i = 0; i < 12 && b.at !== to; i++) go("right"); }; T.enter(charge.layout.indexOf(m)); if (m === "manifold") { const k = [...Array(16).keys()].find((k) => p.R.sum(charge.taps.filter((_, i) => k >> i & 1)) === want[0]); for (let i = 0; i < 4; i++) if ((k >> i & 1) !== b.open[i]) go(`tap-${i}`); go("seal"); } if (m === "drop") { const c = charge.cups.indexOf(want[0]), g = c > 1 ? 1 : 0; if (b.gates[0] !== g) go("gate-0"); if (b.gates[1 + g] !== c % 2) go(`gate-${1 + g}`); go("go"); T.step(3000, 50); } if (m === "tumbler") for (const n of want) { round(n); go("set"); } if (m === "flags") { want.forEach((n, i) => { while (b.arms[i] !== n) go(`arm-${i}`); }); go("show"); } if (m === "tape") { round(charge.frames.indexOf(want[0])); go("punch"); } },
    /* The changed line, done as it is written. */
    follow() { const { charge, bay } = T.P, { page: m, line } = charge.changed, [n] = charge.tables[m][line].say, all = charge.tables[m][line].say; if (m === "manifold") bay[m].open = [0, 1, 2, 3].map((i) => [...Array(16).keys()].find((k) => p.R.sum(charge.taps.filter((_, j) => k >> j & 1)) === n) >> i & 1); if (m === "drop") { const c = charge.cups.indexOf(n); bay[m].gates = [c > 1 ? 1 : 0, c % 2, c % 2]; } if (m === "flags") bay[m].arms = [...all]; if (m === "tape") bay[m].at = charge.frames.indexOf(n); if (m === "tumbler") { bay[m].stops = [...all].slice(0, 2); bay[m].at = all[2]; } return p.R.act(T.P, m, { manifold: "seal", drop: "go", tumbler: "set", flags: "show", tape: "punch" }[m]); },
  };
  return p;
}
const tests = [], test = (name, fn) => tests.push([name, fn]);

test("a fresh page: the first Tab and the first Enter act in the tribute, never on the bar", () => {
  const p = boot(), { document } = p;
  assert.equal(p.first, document.activeElement); assert.equal(document.activeElement.dataset.key, "start"); assert.equal(document.activeElement.closest(".site-bar"), null);
  const next = p.tab(); assert.equal(next, document.activeElement); assert.equal(document.activeElement.dataset.key, "calm"); assert.equal(document.activeElement.closest(".site-bar"), null);
  const q = boot(); q.key("Enter"); assert.equal(q.P.phase, "running"); assert.equal(q.document.activeElement.dataset.key, "bay-1"); assert.equal(q.S.mark, 1, "the yellow frame is where the focus is");
});

test("a whole lesson by keyboard, up to the mistake of the former pupil", () => {
  const p = boot(); p.key("Enter").key("Enter"); assert.equal(p.S.bay, 1); assert.equal(p.focus, "hand-tap-0"); assert.match(p.said(), /Which line is yours\? The left side/);
  p.key("l"); assert.equal(p.S.at, "left"); assert.match(p.said(), /3 of four wells/); assert.equal(p.by("fact-cells").textContent, "Cells3"); assert.equal(p.focus, "back"); p.key("Enter"); assert.equal(p.S.bay, 1);
  p.key("ArrowUp").key("ArrowRight").key("ArrowUp").key("ArrowRight").key("ArrowRight").key("ArrowUp"); assert.equal(p.R.pressure(p.P), 11); assert.match(p.said(), /Pressure 11/); p.key("ArrowRight").key("Enter");
  assert.ok(p.P.done.manifold); assert.equal(p.S.bay, null); assert.equal(p.focus, "bay-2", "the next bay has the focus"); assert.match(p.by("bay-1").getAttribute("aria-label"), /Manifold, safe/);
  p.key("Enter").key("Tab"); for (const m of ["drop", "tumbler"]) p.solve(m); assert.equal(p.focus, "bay-4");
  p.key("Enter"); assert.equal(p.P.bay.flags.arms.join(), "2,2,2,2"); p.key("ArrowDown").key("ArrowRight").key("ArrowUp").key("ArrowRight").key("ArrowDown").key("ArrowRight").key("ArrowUp").key("ArrowRight").key("Enter");
  assert.equal(p.P.errors, 1, "the line as written is an error"); assert.match(p.said(), /never read the binder/); assert.equal(p.focus, "hand-show"); assert.equal(p.R.speed(p.P), 1.25);
  p.solve("flags"); p.solve("tape"); assert.equal(p.P.phase, "safe"); assert.match(p.report(), /Passed, with a remark/); assert.equal(p.focus, "look");
  p.key("Enter"); assert.equal(p.focus, "row-0"); while (p.P.charge.pages[p.S.page - 1] !== "flags") p.key("PageUp"); p.key("b"); assert.equal(p.focus, "hand-in"); p.key("b"); assert.equal(p.focus, "row-0"); p.key("ArrowDown").key("Enter"); assert.equal(p.P.mark.line, 1); p.key("ArrowUp").key("Enter"); assert.equal(p.by("row-0").getAttribute("aria-pressed"), "true"); assert.equal(p.by("row-1").getAttribute("aria-pressed"), "false");
  p.key("b").key("Enter"); assert.match(p.report(), /said 1, 3, 1, 3; the margin adds up with 1, 3, 2, 3/); assert.match(p.report(), /You checked the page as well/); assert.equal(p.focus, "again"); assert.equal(p.by("look"), null);
  p.key("Enter"); assert.equal(p.P.phase, "ready"); assert.equal(p.focus, "start"); assert.equal(p.by("fact-cells").textContent, "Cellsleft side", "nothing of the last charge is left");
});

test("arrows go from bay to bay, past the edge to every side, and back", () => {
  const p = boot(); p.key("Enter").key("ArrowRight"); assert.equal(p.focus, "bay-2"); p.key("ArrowRight"); assert.equal(p.S.at, "right"); assert.match(p.said(), /TW 3526 T/); assert.equal(p.focus, "front"); p.key("ArrowRight"); assert.equal(p.S.at, "back"); p.key("ArrowRight"); assert.equal(p.S.at, "left"); p.key("ArrowRight"); assert.equal(p.S.at, "front"); assert.equal(p.focus, "bay-2");
  p.key("ArrowUp"); assert.equal(p.S.at, "top"); assert.match(p.said(), /amber/); p.key("Escape"); assert.equal(p.focus, "bay-2"); p.key("ArrowDown").key("ArrowDown"); assert.equal(p.S.at, "base"); assert.match(p.said(), /wren/); assert.ok(["cells", "serial", "lamp", "stamp"].every((k) => p.S.seen[k]));
});

test("the clock: format, faster after an error, paper at zero, wound up again", () => {
  const p = boot(); p.key("Enter"); assert.equal(p.R.clock(p.P), "08:00"); p.T.step(1000, 100); assert.equal(p.R.clock(p.P), "07:59"); p.T.enter(1); p.T.use("seal"); assert.equal(p.P.errors, 1); const a = p.P.left; p.T.step(1000, 100); assert.equal(Math.round(a - p.P.left), 1250);
  p.P.left = 60000; assert.equal(p.R.clock(p.P), "01:00"); p.P.left = 59990; assert.equal(p.R.clock(p.P), "59.99"); p.P.left = 4390; assert.equal(p.R.clock(p.P), "04.39");
  p.T.show("setup"); const b = p.P.left; p.T.step(500, 100); assert.equal(p.P.left, b, "the clock waits while the set-up case is open"); p.T.show("lesson"); p.T.step(4000, 100); assert.equal(p.P.phase, "spent"); assert.equal(p.R.clock(p.P), "00.00"); assert.match(p.report(), /ran out/); assert.match(p.report(), /40 g of paper/); assert.equal(p.focus, "look"); p.by("again").focus(); p.key("Enter"); assert.equal(p.P.phase, "ready"); assert.equal(p.P.errors, 0);
});

test("three errors spend the charge; calm has no clock and no limit; strict forgives nothing", () => {
  const p = boot(); p.key("Enter"); p.T.enter(1); for (let i = 0; i < 3; i++) p.T.use("seal"); assert.equal(p.P.phase, "spent"); assert.match(p.report(), /3, one too many/);
  const q = boot(); q.tab(); q.key("Enter"); assert.ok(q.P.calm); assert.equal(q.R.clock(q.P), "--:--"); q.T.enter(1); for (let i = 0; i < 5; i++) q.T.use("seal"); q.T.step(9000, 100); assert.equal(q.P.phase, "running"); for (const m of q.R.MODULES) q.solve(m); assert.equal(q.P.phase, "safe"); assert.match(q.report(), /Clocknone/);
  const r = boot(); r.T.show("setup"); assert.equal(r.focus, "start"); r.by("strict").focus(); r.key("Enter"); assert.equal(r.focus, "strict", "the switch keeps the focus"); r.by("bays-less").focus(); r.key("Enter"); r.key("Enter"); r.by("start").focus(); r.key("Enter"); assert.equal(r.S.screen, "lesson"); assert.equal(r.P.charge.pages.length, 3); assert.equal(r.P.charge.layout.filter((m) => m === "blank").length, 2); assert.equal(r.focus, "start"); r.key("Enter"); r.follow(); assert.equal(r.P.phase, "spent");
});

test("the ball rolls its way, and the bay waits for it", () => {
  const p = boot({ reduced: false }); p.key("Enter"); p.T.enter(2); const { cup } = p.R.way(p.P); p.T.use("go"); assert.ok(p.S.busy); p.T.use("gate-0"); assert.equal(p.P.bay.drop.gates.join(), p.P.charge.start.gates.join(), "nothing moves while it rolls"); p.T.step(400, 16); assert.ok(p.S.busy); const n = p.P.errors + (p.P.done.drop ? 1 : 0); assert.equal(n, 0); p.T.step(2000, 16); assert.ok(!p.S.busy); assert.equal(p.P.done.drop ? 0 : 1, p.P.errors); assert.equal(!!p.P.done.drop, p.P.charge.cups[cup] === p.R.right(p.P.charge, "drop")[0]);
});

test("four hundred charges: each has one changed line, the needed one, that the margin gives away", () => {
  const { R, B } = boot(), pages = new Set();
  for (let seed = 1; seed <= 400; seed++) {
    const c = R.make(seed, { bays: 3 + seed % 3 }), { page, line } = c.changed; pages.add(page); assert.equal(c.layout.length, 6); assert.equal(c.pages.length, 3 + seed % 3); assert.equal(line, R.line(c, page), "it is a line that this case needs");
    for (const m of R.MODULES) c.tables[m].forEach((r, i) => { const s = i + 1 + (m === "tape" ? R.count(r.say[0]) : R.sum(r.say)), changed = m === page && i === line; assert.equal(s !== r.margin, changed, `${seed} ${m} ${i + 1}`); });
    assert.equal((B.page(c, c.pages.indexOf(page) + 1).match(/class="(ink|blot)"/g) || []).length, 2, "one figure in ink, and the note");
    const p = R.play(c); p.phase = "running"; assert.ok(R.right(c, "manifold")[0] <= 20); assert.equal(new Set(c.frames).size, 8); assert.ok(c.tables.tape.every((r) => c.frames.includes(r.say[0]) && c.frames.includes(r.right[0]))); for (const m of c.pages) assert.ok(c.tables.manifold.every((r) => [...Array(16).keys()].some((k) => R.sum(c.taps.filter((_, i) => k >> i & 1)) === r.say[0])));
  }
  assert.equal(pages.size, 5);
});

test("the case: every triangle is sound, every key of a bay lies on its plate, every bay has its place", () => {
  const { H, R } = boot(), pic = new Proxy({}, { get: () => [0, 0, 1, 1] });
  for (const bays of [5, 3]) { const m = H.build(R.make(3, { bays }), pic), f = new Float32Array(m.data); let bad = 0, far = 0; for (let i = 0; i < m.count; i++) { for (let k = 0; k < 3; k++) if (!Number.isFinite(f[i * 7 + k])) bad++; if (Math.abs(f[i * 7]) > 830 || Math.abs(f[i * 7 + 1]) > 580 || Math.abs(f[i * 7 + 2]) > 330) far++; } assert.equal(bad, 0); assert.equal(far, 0); assert.ok(m.count % 3 === 0 && m.count < 60000); assert.equal(m.parts.filter((p) => p.name.startsWith("frame-")).length, 6); assert.equal(m.parts.filter((p) => p.name.startsWith("lamp-")).length, bays); }
  for (const l of Object.values(H.HANDS)) for (const [x, y, w, h] of Object.values(l)) assert.ok(Math.abs(x) + w / 2 <= 196 && Math.abs(y) + h / 2 <= 190);
  assert.equal(H.W / H.H, 1.49);
});

test("no name, word or rule of the game", () => {
  const { R, B, body, T } = boot(), c = R.make(9), text = [body.textContent, ...[0, 1, 2, 3, 4, 5].map((n) => B.page(c, n)), B.setup(T.S.option, "clock"), ...FILES.map(read)].join("\n").replace(/\.\.\/docs\/[\w-]+\.html/g, "");
  for (const w of [/keep talking/i, /nobody explodes/i, /ktane/i, /steel crate/i, /free ?play/i, /hardcore/i, /needy/i, /simon/i, /who.s on first/i, /bomb/i, /detonate/i, /abort/i, /venting/i, /snooze/i]) assert.doesNotMatch(text, w);
});

let failed = 0; for (const [name, fn] of tests) try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.error(`FAIL ${name}\n${e.stack}`); }
console.log(failed ? `${failed} failed` : `${tests.length} passed`); process.exitCode = failed ? 1 : 0;
