"use strict";
/* DOM-stub test for her-story-database, same approach as wopr/test.js: no jsdom,
   the page has no build step. Covers the search (all the words, whole words,
   quotes, tags, five by date, the hidden count), that every clip can be reached
   by words heard before, the yellow eye, session, tags, player, checker, report,
   Turncoats, reduced motion, sound off by default, and that no protected name
   reaches the interface. The real keys, mouse and touch are in capture.js --play.
   Run: node her-story-database/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const HTML = read("index.html"), CODE = ["clips.js", "scenes.js", "app.js"];
/* The things that were pressed in the HTML by data-open and data-text. */
const attrs = (name) => [...HTML.matchAll(new RegExp(`${name}="(\\w+)"`, "g"))].map((m) => m[1]);

function open({ reduced = false, stored = null } = {}) {
  const ids = new Map(), listeners = {}, store = new Map(stored ? [["escolta", stored]] : []);
  let now = 0, frames = [], timers = [], audio = 0, drawn = 0;
  const list = () => { const set = new Set(); return { toggle: (k, on) => (on ? set.add(k) : set.delete(k)), contains: (k) => set.has(k) }; };
  const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === "getImageData" ? (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.("create") ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  class El {
    constructor(tag, id = "") { Object.assign(this, { tag, id, own: {}, on: {}, childNodes: [], parent: null, hidden: false, value: "", text: "", style: {}, checked: false, className: "", tabIndex: 0, type: "", title: "", max: "", width: 0, height: 0, classList: list(), quick: {} }); }
    get textContent() { return this.text + this.childNodes.map((k) => k.textContent).join(""); }
    set textContent(v) { this.text = String(v); this.childNodes = []; }
    get firstChild() { return this.childNodes[0] || null; }
    get isConnected() { return true; }
    appendChild(n) { n.parent = this; this.childNodes.push(n); return n; }
    insertBefore(n) { n.parent = this; this.childNodes.unshift(n); return n; }
    removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); }
    setAttribute(k, v) { this.own[k] = String(v); }
    getAttribute(k) { return this.own[k] ?? null; }
    addEventListener(t, f) { (this.on[t] ??= []).push(f); }
    fire(t, more = {}) { const e = { target: this, preventDefault() { this.prevented = true; }, ...more }; for (const f of this.on[t] || []) f(e); return e; }
    /* only for the parts that app.js looks for inside a window */
    querySelector(q) { if (q.startsWith("#")) return $(q.slice(1)); return (this.quick[q] ??= new El(q)); }
    closest() { return null; }
    focus() { document.activeElement = this; }
    getContext() { drawn++; return pen; }
  }
  const buttons = Object.fromEntries(["data-open", "data-text"].map((a) => [a, attrs(a).map((v) => { const b = new El("button"); b.setAttribute(a, v); return b; })]));
  const document = {
    documentElement: new El("html"), body: new El("body"), createElement: (t) => new El(t), createElementNS: (_, t) => new El(t),
    getElementById: (id) => { assert.ok(HTML.includes(`id="${id}"`) || id.startsWith("ask-") || id.startsWith("end-"), "no element with id " + id); if (!ids.has(id)) { const e = new El("div", id); e.hidden = new RegExp(`id="${id}"[^>]* hidden`).test(HTML); ids.set(id, e); } return ids.get(id); },
    querySelectorAll: (q) => buttons[q.slice(1, -1)],
  };
  const $ = document.getElementById; document.activeElement = document.body;
  const window = {
    matchMedia: (q) => ({ matches: /reduced/.test(q) && reduced }), performance: { now: () => now }, requestAnimationFrame: (f) => frames.push(f),
    setTimeout: (f, ms) => timers.push([now + ms, f]), clearTimeout() {}, addEventListener: (t, f) => { listeners[t] = f; },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, AudioContext: class { constructor() { audio++; } },
  };
  const context = vm.createContext({ window, document, console, Math, Date, Proxy });
  for (const f of CODE) vm.runInContext(read(f), context, { filename: f });
  const pass = (ms) => { for (const end = now + ms; now < end;) { now = Math.min(end, now + 20); const due = frames; frames = []; for (const f of due) f(now); const ready = timers.filter(([t]) => t <= now); timers = timers.filter(([t]) => t > now); for (const [, f] of ready) f(); } };
  const p = {
    E: window.ESCOLTA, T: window.TAPES, $, document, pass, store, audio: () => audio, drawn: () => drawn, get S() { return window.ESCOLTA.S; },
    key: (key) => { const e = { key, target: document.activeElement, preventDefault() { this.prevented = true; } }; listeners.keydown(e); return e; },
    press: (attr, v) => buttons[attr].find((b) => b.getAttribute(attr) === v).fire("click"),
    look: (q) => { $("query").value = q; $("search").fire("submit"); pass(900); return p.shown(); },
    shown: () => $("found").childNodes.map((b) => Number(b.own["data-clip"])),
    eyes: () => $("found").childNodes.map((b) => b.childNodes.length === 2),
    watch: (n) => { p.E.openClip(n); $("play").fire("click"); },
    x: (name) => $("w-" + name).querySelector(".x").fire("click"),
  };
  return p;
}
const same = (a, b, why) => assert.deepStrictEqual([...a], [...b], why);

/* ---- the first screen ---- */
{
  const p = open();
  assert.ok(!p.$("w-text").hidden, "the note is open on a first visit"); assert.match(p.$("text").textContent, /press Search/);
  assert.strictEqual(p.$("query").value, "BELL"); same(p.shown(), []); assert.ok(p.document.documentElement.classList.contains("glare"));
  p.x("text"); assert.strictEqual(p.document.activeElement.id, "query", "closing the note leads to the field");
  /* BELL, as it stands in the field: five of eight, by date, all with the eye */
  p.$("search").fire("submit"); assert.ok(!p.$("wait").hidden); p.pass(820); assert.ok(!p.$("wait").hidden, "0.84 s, as measured"); p.pass(60); assert.ok(p.$("wait").hidden);
  same(p.shown(), [0, 1, 3, 4, 14]); assert.strictEqual(p.$("count").textContent, "8 entries found. SHOWING THE OLDEST 5. 3 STAY HIDDEN."); assert.ok(p.eyes().every(Boolean));
}

/* ---- the rules of the search ---- */
{
  const p = open(), ids = (q) => [...p.E.search(q)].map((c) => c.n), { CLIPS } = p.E;
  assert.ok(CLIPS.length >= 25); const day = (c) => c.date.split("/").reverse().join("") + c.time; for (let i = 1; i < CLIPS.length; i++) assert.ok(day(CLIPS[i - 1]) < day(CLIPS[i]), "clips are in order of date");
  same(ids("raft"), [20, 22, 29, 30]); same(ids("RAFT"), ids("raft")); same(ids("raft hammer"), [29], "all the words"); same(ids("hammer raft"), [29], "in any order");
  same(ids("lantern"), [], "whole words"); same(ids("lanterns"), [18, 20]); same(ids("bakers"), [17], "an apostrophe does not count");
  same(ids('"a hundred and eight"'), [8, 28]); same(ids('"eight and hundred"'), []); same(ids("“a hundred and eight” buns"), [28], "a phrase and a word, with curly quotes"); same(ids('"east wind'), [25], "a quote left open");
  same(ids('"I was at home and I heard nothing"'), [2, 5, 6, 9, 12, 19], "six people say the same sentence");
  same(ids(""), []); same(ids('"" ?!'), []); same(ids("zebra"), []);
  p.look("zebra"); assert.strictEqual(p.$("count").textContent, "0 entries found."); p.look("hammer"); assert.strictEqual(p.$("count").textContent, "1 entry found.");
  p.look("   "); assert.strictEqual(p.$("count").textContent, "Type a word first.");
  same(p.look("night").slice(0, 5), [5, 6, 7, 9, 11]); assert.match(p.$("count").textContent, /STAY HIDDEN/);
}

/* ---- the story can be found: from BELL, only with single words heard before ---- */
{
  const p = open(), words = (c) => c.lines.join(" ").toLowerCase().replace(/['’]/g, "").match(/[a-z0-9]+/g), known = new Set(["bell"]), seen = new Set();
  for (let size = -1; size !== seen.size;) { size = seen.size; for (const w of [...known]) for (const c of [...p.E.search(w)].slice(0, 5)) seen.add(c); for (const c of seen) for (const w of words(c)) known.add(w); }
  assert.strictEqual(seen.size, p.E.CLIPS.length, "every clip can be reached");
  const first = [...p.E.search("bell")].slice(0, 5).map((c) => c.n); for (const q of p.T.REPORT) { assert.ok(!first.includes(q.proof), "no answer in the first search"); assert.strictEqual(q.options.filter((o) => o.startsWith("* ")).length, 1); }
}

/* ---- a clip: play, subtitles, pause, move, end, eye, session, tags ---- */
{
  const p = open(), { $ } = p; p.x("text"); p.look("raft"); $("found").childNodes[0].fire("click");
  assert.match($("t-clip").textContent, /reel 4, cut 21/); assert.strictEqual($("long").textContent, "0 min 14 sec"); assert.ok(!$("w-clip").hidden);
  $("play").fire("click"); assert.ok(!$("player").hidden); assert.strictEqual($("sub").textContent, "It was the best night ever.");
  assert.deepStrictEqual(p.eyes(), [false, true, true, true], "the eye goes when the clip has been played");
  p.pass(1000); assert.ok(Math.abs(p.E.play.t - 1) < 0.05); p.key(" "); p.pass(2000); assert.ok(p.E.play.t < 1.1, "Space stops it"); p.key(" ");
  p.key("ArrowRight"); assert.ok(p.E.play.t > 3.9); assert.match($("sub").textContent, /lanterns/); p.key("ArrowLeft"); p.key("ArrowLeft"); assert.strictEqual(p.E.play.t, 0, "not before the start");
  $("seek").value = "9"; $("seek").fire("input"); assert.match($("sub").textContent, /raft/);
  p.pass(8000); assert.strictEqual(p.E.play, null, "it ends by itself"); assert.ok($("player").hidden && !$("w-clip").hidden);
  $("play").fire("click"); $("seek").value = "999"; $("seek").fire("input"); assert.ok(p.E.play, "the handle at the end does not break it"); p.key("Escape"); assert.strictEqual(p.E.play, null);
  /* no subtitles */
  $("subs").checked = false; $("subs").fire("change"); $("play").fire("click"); assert.strictEqual($("sub").textContent, ""); $("eject").fire("click"); $("subs").checked = true; $("subs").fire("change");
  /* session */
  $("keep").fire("click"); assert.strictEqual($("session").childNodes.length, 1); assert.strictEqual($("keep").textContent, "Take it out"); $("keep").fire("click"); assert.strictEqual($("session").childNodes.length, 0); $("keep").fire("click");
  /* tags are searched like words, also together with them */
  $("tags").value = "Best WITNESS"; $("tags").fire("input"); p.key("Escape"); assert.ok($("w-clip").hidden, "Esc closes the window"); assert.strictEqual(p.document.activeElement, $("found").childNodes[0], "and leads back to the clip in the strip");
  same(p.look("witness"), [20]); same(p.look("witness raft"), [20]); same(p.look('"best witness"'), [20]); same(p.look('"raft best"'), [], "a phrase does not run from the words into the tag");
  p.E.openClip(20); $("tags").value = " "; $("tags").fire("input"); same(p.look("witness"), []);
  $("wipe").fire("click"); assert.strictEqual($("session").childNodes.length, 0); assert.strictEqual($("keep").textContent, "Add to Session");
  /* past searches */
  p.press("data-open", "past"); const past = $("past").childNodes; assert.strictEqual(past[0].textContent, "witness"); past.find((b) => b.textContent === "raft").fire("click"); p.pass(900); same(p.shown(), [20, 22, 29, 30]);
}

/* ---- the checker: red, green, yellow ---- */
{
  const p = open(), { blockColour, BLOCKS } = p.E, red = blockColour(3);
  same([...new Set(BLOCKS)], p.E.CLIPS.map((c) => c.n), "every clip has its blocks, in order");
  p.watch(3); p.key("Escape"); const last = blockColour(3); p.watch(8); p.key("Escape"); const green = blockColour(3);
  assert.strictEqual(blockColour(8), last); assert.strictEqual(new Set([red, last, green]).size, 3); assert.strictEqual(blockColour(5), red);
  p.press("data-open", "check"); assert.match(p.$("grid-say").textContent, /2 of 37 seen/); p.watch(9); p.key("Escape"); assert.match(p.$("grid-say").textContent, /2 of 37/); p.$("refresh").fire("click"); assert.match(p.$("grid-say").textContent, /3 of 37/);
}

/* ---- the report ---- */
{
  const p = open(), { $ } = p, picks = () => $("asks").childNodes.map((l) => l.childNodes[0]), choose = (i, v) => { const s = picks()[i]; s.value = String(v); s.fire("change"); };
  const right = p.T.REPORT.map((q) => q.options.findIndex((o) => o.startsWith("* ")));
  p.press("data-open", "report"); assert.ok(!$("asks").textContent.includes("*"), "the star of the right answer is not shown");
  $("report").fire("submit"); assert.match($("verdict").textContent, /^0 of 5 .*not seen 5 of the 5/);
  right.forEach((v, i) => choose(i, i === 4 ? (v + 1) % 4 : v)); $("report").fire("submit"); assert.match($("verdict").textContent, /^4 of 5/); assert.strictEqual($("ending").childNodes.length, 0);
  choose(4, right[4]); $("report").fire("submit"); assert.match($("verdict").textContent, /All five/); const [send, keep, ...proofs] = $("ending").childNodes; assert.strictEqual(proofs.length, 5);
  proofs[0].childNodes[0].fire("click"); assert.match($("t-clip").textContent, /cut 30/, "each answer leads to its clip");
  keep.fire("click"); assert.strictEqual($("verdict").textContent, p.T.ENDINGS.keep); assert.ok(send);
  /* the visit is kept; what is stored does not have to be ours */
  const q = open({ stored: p.store.get("escolta") }); assert.strictEqual(q.S.ending, "keep"); assert.strictEqual(q.$("verdict").textContent, p.T.ENDINGS.keep);
  q.$("again").fire("click"); assert.strictEqual(q.S.ending, ""); assert.deepStrictEqual([...q.S.seen], []); assert.ok(!q.$("w-text").hidden);
  assert.strictEqual(open({ stored: "not json" }).$("query").value, "BELL");
}

/* ---- Turncoats ---- */
{
  const p = open(), { $, E } = p; p.press("data-open", "bin"); p.press("data-open", "game"); const cells = $("board").childNodes;
  assert.strictEqual(cells.length, 64); same(E.moves(E.game.cells, 1), [19, 26, 37, 44], "the four openings of Reversi");
  cells[0].fire("click"); assert.strictEqual(E.game.cells.filter(Boolean).length, 4, "not a move"); cells[19].fire("click"); assert.strictEqual(E.game.who, 2);
  cells[18].fire("click"); assert.notStrictEqual(E.game.cells[18], 1, "not your turn"); p.pass(700); assert.strictEqual(E.game.who, 1); assert.strictEqual(E.game.cells.filter(Boolean).length, 6);
  /* a run does not go round the edge of the board */
  const edge = Array(64).fill(0); edge[7] = 2; edge[8] = 2; edge[9] = 1; same(E.flips(edge, 6, 1), []);
  /* whole games to the end, always your first move, then your last */
  for (const pick of [0, -1]) { E.newGame(); for (let i = 0; i < 80 && !E.game.over; i++) { if (E.game.who === 1) cells[E.moves(E.game.cells, 1).at(pick)].fire("click"); p.pass(700); } assert.ok(E.game.over); assert.ok(!$("over").hidden); assert.strictEqual(E.moves(E.game.cells, 1).length + E.moves(E.game.cells, 2).length, 0); }
}

/* ---- glare, sound, movement ---- */
{
  const p = open(), root = p.document.documentElement.classList; p.$("glare").fire("click"); assert.ok(!root.contains("glare")); assert.ok(p.$("filter").checked); p.$("filter").checked = false; p.$("filter").fire("change"); assert.ok(root.contains("glare"));
  p.look("bell"); p.watch(0); p.pass(2000); assert.strictEqual(p.audio(), 0, "silent until asked");
  assert.match(HTML, /id="sound" aria-pressed="false">Sound off/);
  const pictures = (reduced) => { const q = open({ reduced }); q.watch(0); const before = q.drawn(); q.pass(3000); return q.drawn() - before; };
  assert.ok(pictures(false) > 30); assert.ok(pictures(true) <= 4, "with reduced motion only the clock of the stamp moves");
}

/* ---- names ---- */
{
  const text = (HTML.replace(/href="\.\.\/docs[^"]*"/, "") + CODE.map(read).join("\n")).toLowerCase();
  for (const word of ["her story", "barlow", "seifert", "l.o.g.i.c", "logic database", "cornerstone", "auth_guest", "db344", "mt-room", "int-room", "00524p", "access limited", "enter query", "querying database", "local storage used", "instant file", "volume missing", "mirror game", "mirror tiles", "hack.nfo", "really_readme", "constabulary", "south east", "portsmouth", "murder"]) assert.ok(!text.includes(word), "protected: " + word);
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(text), "no other host"); assert.ok(!/refs\/|compare\//.test(text));
}
console.log("her-story-database: ok");
