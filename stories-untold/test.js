"use strict";
/* EBBTIDE: the parser, the story from end to end, the bench, the radio, the page on a stand-in for the browser,
   and what must not be in the files. The page is used in Chrome, by keyboard and by finger, in capture.js.
   Run: node stories-untold/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const CORE = require("./core.js"), LAB = require("./lab.js"), FONT = require("./font.js"), read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const { Game, wrap, COLS, ROWS } = CORE, said = (g, line) => g.enter(line).say.join(" / ");
const at = (...lines) => { const g = new Game(); for (const l of lines) g.enter(l); return g; };
const OFFICE = ["in", "search coat", "light lamp", "wait", "wait", "answer phone", "open clock", "take key", "unlock door", "east"];

/* ---- the parser ---- */
{
  const same = (state, lines) => { const first = said(at(...state), lines[0]); assert.ok(first); for (const l of lines) assert.strictEqual(said(at(...state), l), first, `"${l}" is "${lines[0]}"`); };
  same(["in", "search coat"], ["light lamp", "light the lamp with a match", "turn on the lamp", "turn the lamp on", "switch the lamp on", "use matches on the lamp", "ignite lantern", "LIGHT LAMP!", "lig lam"]);
  same(OFFICE, ["turn off the television", "turn the tv off", "switch off telly", "unplug the television", "kill the set", "put out the screen"]);
  same([], ["read notice", "x notice", "examine the sign", "look at the notice", "exa noti"]);
  same(["in"], ["search coat", "look in the pocket", "search the pocket of the coat", "empty the coat"]);
  assert.strictEqual(at("in").s.room, "waiting"); for (const l of ["go in", "north", "enter the waiting room", "go to the waiting room", "n"]) assert.strictEqual(at(l).s.room, "waiting", l);
  assert.strictEqual(at("in", "out").s.room, "landing"); assert.strictEqual(at("in", "x coat", "take it").s.coat, "held", "IT is the last thing");
  assert.strictEqual(at("in then search coat. light lamp").s.lit, true, "several commands in a line"); assert.strictEqual(at("in", "take", "the coat").s.coat, "held", "an answer to TAKE WHAT?"); assert.strictEqual(at("in", "coat", "take").s.coat, "held", "and the other way round");
  // honest replies: a word it does not know, a thing that is not here, a verb without a thing
  assert.match(said(at(), "take the zeppelin"), /don't know the word "zeppelin"/); assert.match(said(at(), "frobnicate bell"), /don't know the verb "frobnicate"/); assert.match(said(at(), "take stove"), /no stove here/); assert.match(said(at(), "open"), /Open what/); assert.match(said(at(), ""), /HELP/); assert.match(said(at("in"), "light lamp"), /nothing to light it with/); assert.match(said(at(), "it"), /IT/);
  assert.strictEqual(at("take zeppelin", "frobnicate", "open").s.turns, 0, "what was not understood takes no turn"); assert.strictEqual(at("help", "inventory", "hint", "score").s.turns, 0);
  const g = at("in", "wait"); g.enter("g"); assert.strictEqual(g.s.turns, 3, "AGAIN");
}
/* ---- undo ---- */
{
  const g = at(...OFFICE, "turn off television"); assert.ok(g.s.off && g.s.room === "landing"); g.enter("undo"); assert.ok(!g.s.off && g.s.room === "office"); while (g.past.length) g.enter("u"); assert.deepStrictEqual({ ...g.s, it: "" }, { ...CORE.START }, "undo goes back to the first turn"); assert.match(said(g, "undo"), /nothing to take back/);
  const back = new Game(JSON.parse(JSON.stringify(at("in", "take coat").save()))); assert.strictEqual(back.s.coat, "held"); back.enter("undo"); assert.strictEqual(back.s.coat, "bench", "a kept place can be undone too");
}
/* ---- the story, with the room of the visitor ---- */
{
  const g = new Game(), room = () => g.room, ev = (l) => g.enter(l).ev; assert.deepStrictEqual(room(), { dark: false, clock: "22:48", ringing: false, photo: 0 });
  ev("read notice"); ev("in"); assert.match(said(g, "east"), /locked/); ev("search coat"); assert.ok(ev("light lamp").includes("lampout")); assert.ok(room().dark && room().clock === "00:00" && room().photo === 1, "the lamp of the room goes out");
  assert.ok(ev("wait").includes("ring") && room().ringing); ev("open clock"); assert.ok(ev("take key").includes("clockrun")); assert.strictEqual(room().clock, "23:40"); assert.match(said(g, "open office door"), /holding the handle/, "not before the call"); assert.ok(ev("answer phone").includes("typing")); assert.ok(!room().ringing);
  ev("open office door"); ev("east"); assert.ok(ev("x person").includes("figure")); assert.match(said(g, "x television"), /:x television/, "the television shows the visitor's own line"); assert.ok(ev("switch it off").includes("tvoff")); assert.strictEqual(g.s.room, "landing");
  ev("ring bell"); ev("ring bell twice"); assert.strictEqual(g.s.box, "steps"); assert.ok(ev("take box").includes("handover")); assert.ok(room().ringing, "now the telephone of the room rings"); assert.deepStrictEqual(ev("answer the telephone"), ["pickup"]);
  g.finish("COME HOME"); assert.ok(g.text.includes("COME HOME")); assert.deepStrictEqual(room(), { dark: false, clock: "23:41", ringing: false, photo: 2 }, "and the light comes back"); assert.match(said(g, "go in"), /UNDO, or RESTART/); assert.ok(ev("restart").includes("restart")); assert.deepStrictEqual(g.s, { ...CORE.START });
  assert.strictEqual(at("ring bell three times").s.rung, 0, "the bell is of no use before she has called");
}
/* every hint, followed, reaches the end */
{
  const g = new Game(), DO = [[/READ THE NOTICE|GO IN\b/, "in"], [/SEARCH it/, "search coat"], [/LIGHT THE LAMP/, "light lamp"], [/WAIT/, "wait"], [/ANSWER THE/, "answer telephone"], [/OPEN THE CLOCK/, "open clock then take key"], [/GO EAST/, "go east"], [/TURN IT OFF/, "turn off television"], [/RING THE BELL/, "ring bell three times"], [/TAKE THE BOX/, "take box"]];
  let n = 0; while (g.s.box !== "carried" && n++ < 30) { const h = said(g, "hint"), d = DO.find(([re]) => re.test(h)); assert.ok(d, h); g.enter(d[1]); } assert.ok(g.s.box === "carried" && n < 20);
}
/* every verb with every thing, everywhere: a whole answer that fits in the band, and no crash */
{
  const places = [[], ["in"], ["in", "search coat", "light lamp"], OFFICE, [...OFFICE, "turn off television"], [...OFFICE, "turn off television", "ring bell 3"], [...OFFICE, "turn off television", "ring bell 3", "take box"]]; let seen = 0; const letters = new Set();
  const fits = (text, rows, what) => { const l = wrap(text); assert.ok(l.length <= rows && l.every((x) => x.length <= COLS), `${what}: ${l.length} lines\n${text}`); for (const c of text) letters.add(c); };
  for (const p of places) { const base = at(...p).save(); for (const verb of Object.values(CORE.VERBS).flat()) for (const [names] of Object.values(CORE.THINGS)) { const g = new Game(JSON.parse(JSON.stringify(base))), line = `${verb} ${names.split(" ")[0]}`, r = g.enter(line); assert.ok(r.say.length || r.ev.length, `${line}: silence`); for (const t of r.say) fits(t, ROWS, line); fits(g.text, 11, `place after ${line}`); seen++; } }
  assert.ok(seen > 5000); const end = new Game(); end.finish("W".repeat(40)); fits(end.text, 11, "end"); for (const c of letters) assert.ok(c === " " || c === "\n" || FONT.glyphs[c], `no glyph for ${c}`);
}
/* ---- the bench and its manual ---- */
{
  const b = new LAB.Bench(), set = (o) => Object.assign(b, o); assert.match(b.press().say[0], /camera is off/); assert.strictEqual(b.stage, 0);
  set({ camera: true, gen: true, wave: 1, amp: true, level: 3, freq: 46 }); assert.ok(b.shake > 0); assert.match(b.press().say[0], /still shaking/); set({ freq: LAB.NOTE }); assert.strictEqual(b.shake, 0, "the picture stops at the note"); assert.ok(b.press().ok);
  assert.match(b.press().say[0], /amplifier is still on/); set({ amp: false, view: 1 }); assert.match(b.missing, /not charged/); b.charging = true; let t = 0; while (!b.tick(.1)) t += .1; assert.ok(t > 3.5 && t < 4.5); assert.ok(b.press().ok); assert.strictEqual(b.charge, 0, "the charge is spent");
  set({ view: 2, wave: 2, amp: true, level: 7 }); b.key("5"); assert.strictEqual(b.nm, "", "keys are dead while the laser is off"); b.laser = true; for (const k of "5899") b.key(k); assert.strictEqual(b.nm, "9"); b.key("C"); for (const k of "589") b.key(k); assert.ok(b.press().ok && b.over); assert.ok(!b.press().ok);
  for (let stage = 0; stage <= 3; stage++) for (let p = 0; p < 4; p++) { const m = LAB.manual(p, stage); assert.ok(m.title && (m.lines || m.steps)); const rows = m.lines ?? [...wrap(m.why, 43), ...m.steps.flatMap((s) => wrap(s, 40))]; assert.ok(rows.length <= 15, "a page of the manual fits"); for (const c of rows.join("")) assert.ok(c === " " || FONT.glyphs[c], `no glyph for ${c}`); }
  assert.ok(LAB.manual(3, 0).lines, "the last test is closed at the start"); assert.ok(LAB.manual(3, 2).steps.join(" ").includes("589"));
}
/* ---- the radio ---- */
{
  const r = new LAB.Radio(); assert.ok(!r.code("1234") && r.tries === 1); assert.ok(r.code("23:40") && r.open); assert.ok(at().enter("read notice").say[0].includes("23:40"), "the notice has the code"); assert.ok(at().enter("read notice").say[0].includes(String(LAB.BOAT)), "and the place of the boat");
  r.tune(1636); assert.match(r.says, /HIGHER/); r.tune(1643); assert.match(r.says, /LOWER/); r.tune(LAB.BOAT); assert.ok(!r.found); assert.match(r.says, /MODE IS WRONG/); r.mode = "AM"; assert.ok(r.found); r.tune(9999); assert.strictEqual(r.khz, LAB.BAND[1]);
}

/* ---- the page, on a stand-in for the browser ---- */
function page({ calm = false, store = new Map() } = {}) {
  const heard = {}, els = {}, html = read("index.html"), ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]), ctx = () => new Proxy({ canvas: { width: 10, height: 10 } }, { get: (o, k) => (k in o ? o[k] : k === "getImageData" ? (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "measureText" ? () => ({ width: 10 }) : () => ({ addColorStop() {} })), set: () => true });
  class El {
    constructor(tag = "div", id = "") { Object.assign(this, { tag, id, on: {}, attr: {}, dataset: {}, style: {}, kids: [], value: "", hidden: false, textContent: "", clientWidth: 1366, clientHeight: 600, width: 0, height: 0 }); }
    get children() { return this.kids; } get firstChild() { return { remove: () => this.kids.shift() }; } append(x) { this.kids.push(x); } addEventListener(t, f) { (this.on[t] ??= []).push(f); } setAttribute(k, v) { this.attr[k] = v; } getAttribute(k) { return this.attr[k]; } focus() { document.activeElement = this; for (const f of this.on.focus ?? []) f({}); } closest() { return null; } querySelector() { return new El(); }
    getContext(kind) { return kind === "webgl2" ? null : ctx(); } getBoundingClientRect() { return { left: 0, top: 0, width: 1366, height: 600 }; } fire(t, e = {}) { let stopped = false; for (const f of this.on[t] ?? []) f({ preventDefault() { stopped = true; }, target: this, button: 0, ...e }); return stopped; }
  }
  for (const id of ids) els[id] = new El("div", id); const document = { body: new El("body"), getElementById: (id) => { assert.ok(els[id], `no element ${id} in the page`); return els[id]; }, querySelector: () => new El(), querySelectorAll: () => [], createElement: (t) => { const e = new El(t); if (t === "canvas") { const c = ctx(); e.getContext = () => c; } return e; } }; document.activeElement = document.body;
  const w = { document, console, Math, Date, JSON, Path2D: class {}, addEventListener: (t, f) => { heard[t] = f; }, matchMedia: () => ({ matches: calm, addEventListener() {} }), devicePixelRatio: 1, requestAnimationFrame() {}, scrollTo() {}, ResizeObserver: class { observe() {} }, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) } }; w.window = w; vm.createContext(w);
  vm.runInContext([...html.matchAll(/<script src="([^"]+)"/g)].map((m) => read(m[1])).join("\n"), w, { filename: "ebbtide.js" });
  const E = w.EBBTIDE, key = (k, more = {}) => { let stopped = false; const e = { key: k, preventDefault() { stopped = true; }, ...more }; for (const f of document.activeElement.on.keydown ?? []) f(e); heard.keydown(e); return stopped; };
  return { E, G: E.G, document, els, key, store, type: (text) => { els.line.value = text; els.ask.fire("submit"); } };
}
{
  const p = page(), { E, G, document, els, key, type } = p; assert.strictEqual(document.activeElement.id, "line", "a fresh visit: the keyboard is on the line of the television");
  assert.ok(!key("Tab"), "Tab is left alone: it goes on to the buttons under the picture"); assert.strictEqual(G.tv.mode, "tape"); assert.ok(!key("F5"));
  E.run(5); assert.strictEqual(G.tv.mode, "tape", "the tape takes its time"); assert.ok(key("x")); assert.strictEqual(G.tv.mode, "story", "any key ends it"); type("go in"); assert.strictEqual(G.game.s.room, "waiting"); E.run(8); type("read notice"); type("search coat"); assert.ok(els.said.kids.some((k) => /matches/.test(k.textContent)), "replies are said to screen readers");
  { const { pages } = G.say, n = pages[0].length; G.say.n = 0; const t = G.t; while (G.say.n < n) E.step(.02); assert.ok(Math.abs((G.t - t) - n / 20) < .1, "20 letters a second, as measured"); }
  E.run(2); assert.ok(E.ready()); type("light lamp"); assert.strictEqual(G.mix, 1, "the lamp of the room waits for the end of the reply"); E.run(15); assert.strictEqual(G.mix, 0); assert.strictEqual(G.clock, "00:00"); type("undo"); E.run(4); assert.strictEqual(G.mix, 1, "undo lights it again"); type("light lamp"); type("wait"); assert.strictEqual(G.game.s.lit, true); E.run(14);
  assert.ok(G.game.room.ringing); for (const l of ["wait", "answer phone", "open clock", "take key", "e", "e"]) type(l); assert.strictEqual(G.game.s.room, "office"); type("turn tv off"); E.run(30); assert.ok(G.tv.mode === "story" && G.game.s.off, "after the dark, the story goes on"); type("ring bell three times"); type("take box"); E.run(20); assert.ok(!els.phone.hidden); els.phone.fire("click"); E.run(12); assert.strictEqual(G.scene, "manual", "the telephone leads to the manual");
  assert.ok(key("Enter")); E.run(1); assert.ok(key("Enter")); assert.strictEqual(G.book.page, 1); key("Enter"); assert.strictEqual(G.scene, "bench"); assert.strictEqual(document.activeElement.id, "camera"); els.run.fire("click"); assert.match(els["bench-say"].textContent, /camera is off/);
  const go = (what, v) => E.use(what, v); go("camera"); go("gen"); go("wave", 1); els.freq.value = "47"; els.freq.fire("input"); go("amp"); go("level", 3); els.run.fire("click"); assert.strictEqual(G.bench.stage, 1); E.run(5); go("amp"); go("view", 1); go("charge"); E.run(5); assert.strictEqual(els["charge-out"].textContent, "READY"); go("run"); go("view", 2); go("wave", 2); go("amp"); go("level", 7); go("laser"); els.nm.value = "589"; els.nm.fire("input"); go("run"); assert.ok(G.bench.over && !els["to-radio"].hidden); E.run(12);
  els["to-radio"].fire("click"); assert.strictEqual(document.activeElement.id, "word"); const word = (t) => { els.word.value = t; els.send.fire("submit"); }; word("0000"); assert.ok(!G.radio.open); word("2340"); assert.ok(G.radio.open); E.tuneTo({ mode: "AM" }); E.tuneTo({ khz: 1640 }); word("We left a light on"); E.run(11); assert.strictEqual(G.scene, "tv"); E.run(40); assert.strictEqual(G.mix, 1, "the lamp comes on"); assert.ok(G.game.text.includes("WE LEFT A LIGHT ON"));
  const again = page({ store: p.store }); assert.ok(again.G.game.s.end && again.G.bench.over, "the place is kept"); again.key("x"); again.type("restart"); assert.ok(!again.G.game.s.end && !again.G.radio.open && again.G.tv.mode === "tape");
}
{
  const p = page({ calm: true }), { E, G } = p; assert.strictEqual(E.tape(0, false).full, 176, "reduced motion: the picture is whole at once"); E.begin(); for (const l of ["in", "search coat", "light lamp"]) p.type(l); let most = 0; for (let i = 0; i < 200; i++) { E.step(.05); most = Math.max(most, G.flash); assert.ok(G.mix === 0 || G.mix === 1, "no flicker"); } E.EVENTS.tvoff(); for (let i = 0; i < 200; i++) { E.step(.05); most = Math.max(most, G.flash); } assert.strictEqual(most, 0, "and no flash");
}
/* ---- the files ---- */
const files = ["index.html", "style.css", "font.js", "core.js", "lab.js", "view.js", "rooms.js", "screens.js", "benches.js", "app.js"], text = files.map(read).join("\n").replace(/\.\.\/docs\/stories-untold\.html|docs\/stories-untold\.md|refs\/stories-untold\//g, "");
for (const no of [/stories untold/i, /house abandon/i, /no code/i, /screen burn/i, /devolver/i, /futuro/i, /\bcc86\b/i, /\blzr\b/i, /sync ?master/i, /\bmemx\b/i, /\bjnf\b/i, /lab conduct/i, /station process/i, /last session/i, /experimental sciences/i, /one nightmare/i, /transmitting/i, /initialising/i, /driveway/i]) assert.ok(!no.test(text), `${no} is of the game`);
assert.ok(!/https?:\/\//.test(text), "no address outside the page"); assert.ok(!/refs\/|compare\//.test(text), "no film frames in the page"); assert.ok(read("index.html").indexOf("site-bar") < read("index.html").indexOf("<main>")); assert.ok(/prefers-reduced-motion/.test(text));
console.log("stories-untold: all passed");
