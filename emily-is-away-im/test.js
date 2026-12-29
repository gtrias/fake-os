"use strict";
/* DOM-stub test for emily-is-away-im, same approach as wopr/test.js: no jsdom, the
   page has no build step. Covers the sign in, the choice among three, writing with any
   key, tap and the option that writes at once, the times measured on the trailer, what
   is remembered, the four ends, colours, reload, and that no protected name reaches the
   interface. Real keys, mouse and touch: capture.js --play.
   Run: node emily-is-away-im/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const HTML = read("index.html");

function open({ stored = null } = {}) {
  const ids = new Map(), store = new Map(stored ? [["cordill", stored]] : []), keys = [];
  let now = 0, serial = 0, timers = [], audio = 0;
  class El {
    constructor(tag, id = "") { const set = new Set(); Object.assign(this, { tagName: tag, id, own: {}, on: {}, children: [], parent: null, text: "", style: {}, dataset: {}, className: "", value: "", disabled: false, hidden: false, scrollHeight: 0, clientHeight: 0, scrollTop: 0, quick: {}, classList: { add: (k) => set.add(k), remove: (k) => set.delete(k) } }); }
    get childNodes() { return this.children; }
    get firstChild() { return this.children[0] || null; }
    get textContent() { return this.text + this.children.map((c) => (typeof c === "string" ? c : c.textContent)).join(""); }
    set textContent(v) { this.text = String(v); this.children = []; }
    append(...n) { for (const c of n) { if (typeof c !== "string") c.parent = this; this.children.push(c); } }
    appendChild(n) { this.append(n); return n; }
    replaceChildren(...n) { this.text = ""; this.children = []; this.append(...n); }
    contains(n) { for (; n; n = n.parent) if (n === this) return true; return false; }
    setAttribute(k, v) { this.own[k] = String(v); }
    getAttribute(k) { return this.own[k] ?? null; }
    addEventListener(t, f) { (this.on[t] ??= []).push(f); }
    closest(q) { for (let n = this; n; n = n.parent) if (q.split(", ").includes(n.tagName)) return n; return null; }
    querySelector(q) { return this.id === "w-card" && q === ".min" ? null : (this.quick[q] ??= Object.assign(new El("button"), { parent: this })); }
    focus() { document.activeElement = this; }
    fire(t, more = {}) { const e = { target: this, preventDefault() { this.prevented = true; }, ...more }; for (let n = this; n; n = n.parent) for (const f of n.on[t] || []) f(e); return e; }
    click() { assert.ok(!this.disabled, "a disabled button was pressed"); return this.fire("click"); }
  }
  const document = {
    createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), addEventListener: (t, f) => keys.push(f),
    getElementById: (id) => {
      const m = new RegExp(`<(\\w+)[^>]* id="${id}"[^>]*>`).exec(HTML); assert.ok(m, "no element with id " + id);
      if (!ids.has(id)) ids.set(id, Object.assign(new El(m[1], id), { hidden: / hidden>/.test(m[0]), disabled: / disabled>/.test(m[0]) }));
      return ids.get(id);
    },
  };
  const $ = document.getElementById; document.activeElement = new El("body");
  const node = () => ({ connect() {}, start() {}, stop() {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } });
  const window = {
    performance: { now: () => now }, setInterval() {}, addEventListener() {},
    setTimeout: (f, ms) => { timers.push({ id: ++serial, at: now + ms, f }); return serial; }, clearTimeout: (id) => { timers = timers.filter((t) => t.id !== id); },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    AudioContext: class { constructor() { audio++; this.currentTime = 0; } createOscillator() { return node(); } createGain() { return node(); } close() {} },
  };
  const context = vm.createContext({ window, document, console, Math, JSON });
  for (const f of ["story.js", "app.js"]) vm.runInContext(read(f), context, { filename: f });
  const pass = (ms) => { const end = now + ms; for (;;) { const next = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!next) break; now = next.at; timers = timers.filter((t) => t !== next); next.f(); } now = end; };
  const p = { C: window.CORDILL, T: window.STORY, $, pass, store, audio: () => audio, document,
    key: (key, more = {}) => { const e = { key, target: document.activeElement, preventDefault() { this.prevented = true; }, ...more }; for (const f of keys) f(e); return e; },
    log: () => $("log").children.map((c) => c.textContent), draft: () => $("reply").textContent,
    sign() { $("nick").value = "paperboat"; $("nick").fire("input"); $("name").value = "Alex"; $("name").fire("input"); $("sign").fire("submit"); $("icon-ok").click(); },
    until(phase) { for (let i = 0; p.C.phase !== phase; i++) { assert.ok(i < 400, `never got to ${phase}, still ${p.C.phase}`); pass(100); } },
    answer(i) { p.until("choose"); p.key(String(i + 1)); while (p.C.phase === "write") p.key("j"); p.key("Enter"); },
    /* plays from here to the end; i(evening, beat) is the answer */
    through(i) { for (;;) { const n = p.C.S.evening; for (let b = 0; b < p.T.evenings[n].beats.length; b++) p.answer(i(n, b)); p.until("over"); $("reply").children[0].click(); if (n === 4) return p.C.S; } } };
  return p;
}
const test = (name, f) => { f(); console.log("ok  " + name); };

test("sign in needs both names, then picture, date, list and chat", () => {
  const p = open(), { $ } = p;
  assert.equal(p.C.front, "w-sign"); assert.ok($("enter").disabled);
  $("nick").value = "paperboat"; $("nick").fire("input"); assert.ok($("enter").disabled);
  $("any-name").click(); assert.ok(p.T.names.includes($("name").value)); assert.ok(!$("enter").disabled);
  $("sign").fire("submit"); assert.equal(p.C.front, "w-icons"); assert.equal($("grid").children.length, 12);
  $("grid").children[2].click(); $("icon-ok").click(); assert.equal(p.C.S.icon, "moon");
  assert.equal($("date").hidden, false); assert.equal($("date-day").textContent, "Friday, 22 June 2001");
  $("date").click(); assert.equal(p.C.front, "w-list");
  p.pass(1200); assert.match($("people").children[0].textContent, /tinkite.*here/s); p.pass(1500);
  assert.equal(p.C.front, "w-chat"); assert.deepEqual(p.log(), ["tinkite has picked up"]);
});

test("times of the trailer: 1 s, then the sign for 1 to 2 s, then the message and three answers together", () => {
  const p = open(); p.sign(); p.$("date").click(); p.pass(2700);
  p.pass(990); assert.equal(p.$("typing").textContent, ""); p.pass(20); assert.equal(p.$("typing").textContent, "tinkite is writing...");
  p.pass(980); assert.equal(p.log().length, 1); p.pass(20);
  assert.equal(p.log()[1], "tinkite: alex! youre here"); assert.equal(p.$("typing").textContent, ""); assert.equal(p.$("reply").children.length, 3);
});

test("any key writes the chosen message, one to three letters each, and Enter sends it", () => {
  const p = open(); p.sign(); p.until("choose"); assert.match(p.draft(), /^1\.always2\.not for long3\./);
  p.key("2"); assert.equal(p.draft(), "");
  const text = p.T.evenings[0].beats[0].ask[1][1]; let old = 0;
  for (const k of ["x", " ", "7", "Enter", "ñ"]) { assert.ok(p.key(k).prevented); const n = p.draft().length; assert.ok(n - old >= 1 && n - old <= 3); old = n; assert.ok(text.startsWith(p.draft())); }
  for (const k of ["Shift", "Tab", "F5", "ArrowLeft"]) { assert.ok(!p.key(k).prevented); assert.equal(p.draft().length, old); }
  assert.ok(!p.key("r", { ctrlKey: true }).prevented); assert.ok(p.$("send").disabled);
  p.key("Backspace"); assert.equal(p.draft().length, old - 2);
  while (p.C.phase === "write") p.key("a");
  assert.equal(p.draft(), text); assert.ok(!p.$("send").disabled); p.key("a"); assert.equal(p.C.phase, "full");
  p.key("Enter", { repeat: true }); assert.equal(p.C.phase, "full");
  p.key("Enter"); assert.equal(p.log().at(-1), "paperboat: " + text); assert.ok(p.$("send").disabled); assert.equal(p.draft(), "");
  p.key("a"); p.key("1"); assert.equal(p.C.phase, "wait");
  p.until("choose"); assert.equal(p.log().at(-2), "tinkite: then ill write fast");
});

test("a choice can be taken back, with Escape or by rubbing it out", () => {
  const p = open(); p.sign(); p.until("choose"); p.key("1"); p.key("a"); p.key("Escape"); assert.equal(p.C.phase, "choose");
  p.key("3"); p.key("a"); p.key("Backspace"); p.key("Backspace"); assert.equal(p.C.phase, "choose"); assert.equal(p.log().length, 2);
});

test("pointer and touch: click an answer, tap to write, click the envelope", () => {
  const p = open(); p.sign(); p.until("choose"); p.$("reply").children[0].click(); assert.equal(p.draft(), "", "the click that chooses does not write");
  let taps = 0; while (p.C.phase === "write") { p.$("reply").click(); taps++; } assert.ok(taps > 5);
  p.$("send").click(); assert.match(p.log().at(-1), /^paperboat: always\. well/);
});

test("the option writes the message at once, also a half-written one", () => {
  const p = open(); p.sign(); p.until("choose"); p.key("1"); p.key("a"); p.$("auto").click(); assert.equal(p.C.phase, "full"); p.$("send").click();
  p.until("choose"); p.key("1"); assert.equal(p.C.phase, "full");
});

test("Enter and Space on another button are not writing; letters are", () => {
  const p = open(); p.sign(); p.until("choose"); p.key("1"); p.$("profile").focus();
  assert.ok(!p.key("Enter").prevented); assert.ok(!p.key(" ").prevented); assert.equal(p.draft(), ""); p.key("a"); assert.ok(p.draft().length);
  p.$("profile").click(); assert.equal(p.C.front, "w-card"); const n = p.draft().length; p.key("a"); assert.equal(p.draft().length, n); p.key("Escape"); assert.equal(p.C.front, "w-chat");
});

test("windows can be put away and brought back from the taskbar", () => {
  const p = open(); p.sign(); p.until("choose"); p.$("w-chat").querySelector(".x").click(); assert.ok(p.$("w-chat").hidden); assert.equal(p.C.front, "w-list");
  p.key("1"); assert.equal(p.C.phase, "choose"); p.$("tasks").children[1].click(); assert.equal(p.C.front, "w-chat"); p.key("1"); assert.equal(p.C.phase, "write");
});

test("colours: the band, Berta's remark once, and never one colour on itself", () => {
  const p = open(); p.sign(); p.until("choose"); p.$("paper").click(); p.$("palette").children[12].click();
  assert.equal(p.C.S.paper, "#000000"); assert.equal(p.C.S.ink, "#ffffff"); p.$("ink").click(); p.$("palette").children[3].click();
  p.answer(0); assert.equal(p.$("log").children.at(-1).style.background, "#000000"); assert.equal(p.$("log").children.at(-1).style.color, "#00fc00");
  p.answer(0); p.until("choose"); assert.equal(p.log().filter((l) => l.includes("painted your letters")).length, 1);
});

test("a note stays 3 seconds", () => {
  const p = open(); p.sign(); p.answer(0); p.answer(0); p.answer(0); assert.equal(p.$("note").textContent, "berta keeps that one");
  p.pass(2990); assert.equal(p.$("note").textContent, "berta keeps that one"); p.pass(600); assert.equal(p.$("note").textContent, "");
});

test("what is chosen comes back years later", () => {
  for (const [i, words] of [[0, "bridges since you were six"], [1, "nine hours by train"], [2, "oh. ok. good for you"]]) {
    const p = open(); p.sign(); p.through((n, b) => (n === 0 && b === 2 ? i : 0));
    assert.ok(p.log().some((l) => l.startsWith("tinkite: you wrote:") && l.includes(words)));
  }
  const seen = new Set();
  for (let i = 0; i < 3; i++) { const p = open(); p.sign(); for (let n = 0; n < 3; n++) { for (let b = 0; b < p.T.evenings[n].beats.length; b++) p.answer(n === 2 && b === 2 ? i : 0); p.until("over"); p.$("reply").children[0].click(); } p.until("choose"); seen.add(p.log()[2]); }
  assert.equal(seen.size, 3);
});

test("four ends, and the last evening can be played again from where it was", () => {
  const best = (p) => (n, b) => { const beat = p.T.evenings[n].beats[b], list = typeof beat.ask === "function" ? beat.ask(p.C.S) : beat.ask; return beat.last ? 0 : list.map((a) => a[3]?.near || 0).reduce((m, v, i, all) => (v > all[m] ? i : m), 0); };
  const worst = (p) => (n, b) => { const beat = p.T.evenings[n].beats[b], list = typeof beat.ask === "function" ? beat.ask(p.C.S) : beat.ask; return beat.last ? 1 : list.map((a) => a[3]?.near || 0).reduce((m, v, i, all) => (v < all[m] ? i : m), 0); };
  const p = open(); p.sign(); p.through(best(p)); assert.equal(p.$("end-name").textContent, "Wind in April"); console.log("    nearest:", p.C.S.near);
  for (const [i, name] of [[1, "A Street on Paper"], [2, "A Good Line"]]) { const near = p.C.S.near; p.$("again-last").click(); assert.equal(p.C.S.evening, 4); p.through((n, b) => (p.T.evenings[n].beats[b].last ? i : best(p)(n, b))); assert.equal(p.C.S.near, near); assert.equal(p.$("end-name").textContent, name); }
  assert.equal(p.$("end-count").textContent, "3 of 4 ends seen");
  const again = open({ stored: p.store.get("cordill") }); assert.equal(again.C.S.evening, 4); assert.equal(again.C.S.seen.length, 3); assert.ok(again.C.S.near < p.C.S.near);
  p.$("again-all").click(); assert.equal(p.C.S.near, 0); assert.equal(p.C.S.nick, "paperboat"); p.through(worst(p)); assert.equal(p.$("end-name").textContent, "Nobody’s Turn"); console.log("    farthest:", p.C.S.near);
  assert.equal(p.$("end-count").textContent, "4 of 4 ends seen");
});

test("every path has its texts, answers fit in the box, and most messages say more than their label", () => {
  const { T } = open(); let longer = 0, all = 0;
  for (const kite of ["me", "her", "string"]) for (const pier of [0, 1]) for (const party of [0, 1]) for (const train of ["yes", "try", "no"]) for (const news of ["glad", "far", "oh"]) {
    const s = { me: "alexandria", near: 5, last: 0, f: { kite, pier, party, train, news, lost: 0 } };
    for (const e of T.evenings) for (const b of e.beats) {
      for (const t of b.says) { const v = typeof t === "function" ? t(s) : t; assert.ok(typeof v === "string" && v.length < 130, String(v)); }
      const list = typeof b.ask === "function" ? b.ask(s) : b.ask; assert.equal(list.length, 3);
      for (const [label, text, back] of list) { all++; if (text.length > label.length) longer++; assert.ok(label.length < 34 && text.length < 105, text); assert.ok(typeof (typeof back === "function" ? back(s) : back) === "string"); }
    }
    for (const e of Object.values(T.ends)) for (const t of e.text(s)) assert.ok(t);
  }
  assert.ok(longer / all > .9);
});

test("sound only when asked", () => { const p = open(); p.sign(); p.answer(0); assert.equal(p.audio(), 0); p.$("sound").click(); assert.equal(p.audio(), 1); });

test("every letter has a drawing, and nothing protected is in the interface", () => {
  const { T } = open(), map = read("lettering.py"), body = read("story.js").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const ch of new Set(body.replace(/\\./g, ""))) if (/[A-Za-z0-9.,:;!?'’·]/.test(ch)) assert.ok(map.includes(`"${ch}": (`) , "no drawing for " + ch);
  const page = (HTML.replace(/\.\.\/docs\/[\w-]+\.html/g, "") + body + read("app.js").replace(/\/\*[\s\S]*?\*\//g, "")).toLowerCase();
  for (const word of ["emily", "emerly", "emerz", "evelyn", "eol ", "aol", "aim ", "buddy", "facenook", "youtoob", "windows xp", "steam", "seeley", "punk4eva", "instant message", "sign in", "personal profile", "will remember that", "snow patrol", "blink", "http://", "https://"]) assert.ok(!page.replace("http://www.w3.org/2000/svg", "").replaceAll("http://www.w3.org/2000/svg", "").includes(word), "protected or remote: " + word);
  assert.equal(T.nick, "tinkite"); assert.match(read("style.css"), /prefers-reduced-motion/);
});
