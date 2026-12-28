"use strict";
/* node 2001-hal-9000/test.js — runs app.js against a small DOM stub. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

/* ---------- stub ---------- */
function boot({ calm = false } = {}) {
  const els = new Map(), timers = [], onWindow = {};
  class El {
    constructor(id) { this.id = id; this.attrs = {}; this.on = {}; this.innerHTML = ""; this.textContent = ""; this.value = ""; this.hidden = false; this.className = ""; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    addEventListener(t, f) { (this.on[t] ||= []).push(f); }
    focus() {}
  }
  const $ = (id) => { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); };
  const body = new El("body");
  body.className = "view-eye";
  const spoken = [];
  const win = {
    matchMedia: (q) => ({ matches: q.includes("reduced-motion") && calm, addEventListener() {} }),
    addEventListener: (t, f) => (onWindow[t] ||= []).push(f),
    speechSynthesis: { getVoices: () => [{ localService: false, lang: "en-US", name: "remote" }, { localService: true, lang: "en-GB", name: "local" }], cancel() {}, speak: (u) => spoken.push(u) },
    SpeechSynthesisUtterance: function (text) { this.text = text; },
  };
  const document = { getElementById: $, body, activeElement: null, querySelector: () => null, documentElement: { style: { setProperty(k, v) { this[k] = v; } } } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "app.js"), "utf8"), {
    window: win, document, performance: { now: () => 0 }, requestAnimationFrame: () => 1, setTimeout: (f) => timers.push(f), console,
  }, { filename: "app.js" });
  const target = (sel, value) => ({ closest: (s) => (s === `[${sel}]` ? { getAttribute: () => value } : null) });
  return {
    $, body, spoken, app: win.ARGUS, root: document.documentElement,
    click: (id) => $(id).on.click.forEach((f) => f({ target: {} })),
    press: (act) => $("stage").on.click.forEach((f) => f({ target: target("data-act", act) })),
    square: (i) => $("stage").on.click.forEach((f) => f({ target: target("data-sq", String(i)) })),
    key: (key, focus) => onWindow.keydown.forEach((f) => f({ key, preventDefault() {}, target: focus ? target("data-act", focus) : { closest: () => null } })),
    keyInBox: (key) => onWindow.keydown.forEach((f) => f({ key, preventDefault() {}, target: { closest: (s) => (s.includes("input") ? {} : null) } })),
    talk: (line) => { $("say").value = line; $("talkForm").on.submit.forEach((f) => f({ preventDefault() {} })); return $("caption").textContent; },
    timers: () => { while (timers.length) timers.shift()(); },
    run: (s, step = 0.1) => { for (let t = 0; t < s; t += step) win.ARGUS.tick(step); },
  };
}
const sq = (n) => (8 - +n[1]) * 8 + n.charCodeAt(0) - 97;
let count = 0;
function test(name, fn) { fn(); count++; console.log("ok  " + name); }

/* ---------- views ---------- */
test("tabs and F1-F5 show exactly one screen", () => {
  const t = boot();
  assert.equal(t.app.view, "eye");
  ["eye", "console", "vitals", "core", "chess"].forEach((v, i) => {
    t.key("F" + (i + 1));
    assert.equal(t.app.view, v);
    for (const k of ["eye", "console", "vitals", "core", "chess"]) {
      assert.equal(t.$("view-" + k).hidden, k !== v);
      assert.equal(t.$("tab-" + k).getAttribute("aria-selected"), String(k === v));
    }
    assert.equal(t.body.className, "view-" + v);
  });
  t.click("tab-core");
  assert.equal(t.app.view, "core");
});
test("no drawing contains a broken number and no film name reaches the screens", () => {
  const t = boot();
  for (const v of ["eye", "console", "vitals", "core", "chess"]) {
    t.app.setView(v);
    const all = t.$("svg-" + v).innerHTML + t.$("tr").innerHTML + t.$("men").innerHTML + t.app.SCREENS.map((s, i) => t.$("scr" + i).innerHTML).join("");
    assert.doesNotMatch(all, /NaN|undefined|Infinity/);
    assert.doesNotMatch(all, />[^<]*(HAL|9000)/);
  }
  t.app.SCREENS.forEach((s) => s.bag.forEach((draw) => assert.doesNotMatch(draw(3.7), /NaN|undefined|Infinity/)));
});

/* ---------- the voice ---------- */
test("talking: refuses the hatch, opens the screens it is asked for", () => {
  const t = boot();
  assert.match(t.talk("Open the pod bay doors"), /stays shut/);
  assert.equal(t.app.view, "eye");
  t.talk("Let's play chess");
  assert.equal(t.app.view, "chess");
  t.talk("How is the crew?");
  assert.equal(t.app.view, "vitals");
  t.talk("I am going to disconnect you");
  assert.equal(t.app.view, "core");
  const before = t.$("caption").textContent;
  assert.equal(t.talk("   "), before);
  assert.match(t.talk("qwerty"), /heard you/);
  assert.equal(t.$("say").value, "");
});
test("typing in the box never drives the screens", () => {
  const t = boot();
  t.app.setView("console");
  t.keyInBox("3");
  assert.equal(t.app.wall.shown[2], 0);
});
test("the voice is off by default, uses only a local one, and slows with the core", () => {
  const t = boot();
  t.talk("hello");
  assert.equal(t.spoken.length, 0);
  t.click("actSound");
  t.talk("hello");
  const u = t.spoken.at(-1);
  assert.equal(u.voice.name, "local");
  t.app.setView("core"); t.press("enter");
  for (let k = 0; k < 12; k++) t.press("mod:" + k);
  assert.ok(t.spoken.at(-1).rate < u.rate && t.spoken.at(-1).pitch < u.pitch);
});

/* ---------- S2 ---------- */
test("console: a screen, a desk key or a number cuts one picture and it goes round", () => {
  const t = boot();
  t.app.setView("console");
  const first = t.$("scr1").innerHTML, other = t.$("scr2").innerHTML;
  t.press("screen:1");
  assert.notEqual(t.$("scr1").innerHTML, first);
  assert.equal(t.$("scr2").innerHTML, other);
  t.key("2");
  t.key("Enter", "screen:1");
  assert.equal(t.app.wall.shown[1], 0);
  assert.equal(t.$("scr1").innerHTML, first);
});
test("console: left alone, the pictures change by themselves", () => {
  const t = boot();
  t.app.setView("console");
  t.run(20);
  assert.ok(t.app.wall.shown.filter((n) => n !== 0).length >= 4);
});

/* ---------- S3 ---------- */
test("life signs: the film sequence cuts and turns red in the measured order", () => {
  const t = boot();
  t.app.setView("vitals");
  assert.equal(t.app.vitPanel(), "monitor");
  t.click("actMain");
  const seen = [], red = [];
  for (let s = 0; s < 60; s += 0.1) {
    t.app.tick(0.1);
    const p = t.app.vitPanel();
    if (seen.at(-1) !== p) seen.push(p);
    t.app.vit.at.forEach((a, i) => { if (t.app.vit.t >= a && !red.includes(i)) red.push(i); });
  }
  assert.deepEqual(seen, ["monitor", "fault", "monitor", "fault", "failing", "monitor", "ended"]);
  assert.deepEqual(red, [1, 4, 0, 3, 5, 2]);
  assert.match(t.$("svg-vitals").innerHTML, /ENDED/);
  t.click("actAlt");
  assert.equal(t.app.vitPanel(), "monitor");
  assert.ok(t.app.vit.at.every((a) => a === null));
});
test("life signs: the letters of a sign sink and jump back every second", () => {
  const t = boot();
  t.app.setView("vitals"); t.click("actMain");
  t.app.vit.t = 10.4; t.app.redraw();
  const high = +t.$("signInk").getAttribute("opacity");
  t.app.tick(0.9);
  const low = +t.$("signInk").getAttribute("opacity");
  t.app.tick(0.15);
  assert.ok(low < 0.3 && high > 0.9 && +t.$("signInk").getAttribute("opacity") > 0.9);
});
test("life signs: each row fails and recovers by hand; six flat rows end it", () => {
  const t = boot();
  t.app.setView("vitals");
  t.press("row:0");
  assert.match(t.$("svg-vitals").innerHTML, /HEART PRESSURE: failing/);
  t.key("1");
  assert.match(t.$("svg-vitals").innerHTML, /HEART PRESSURE: normal/);
  for (let i = 1; i <= 6; i++) t.key(String(i));
  t.run(7);
  assert.equal(t.app.vitPanel(), "ended");
});
test("reduced motion: the sequence advances one shot per press", () => {
  const t = boot({ calm: true });
  t.app.setView("vitals");
  t.click("actMain");
  const seen = [t.app.vitPanel()];
  for (let i = 0; i < 5; i++) { t.click("actMain"); seen.push(t.app.vitPanel()); }
  assert.deepEqual(seen, ["fault", "monitor", "fault", "failing", "monitor", "ended"]);
  assert.equal(t.$("signInk").getAttribute("opacity"), "1");
  t.click("actMain");
  assert.equal(t.app.vitPanel(), "monitor");
});

/* ---------- S4 ---------- */
test("core: plate, modules one by one, silence, message, and back", () => {
  const t = boot();
  t.app.setView("core");
  t.press("mod:0");
  assert.equal(t.app.core.out[0], false, "nothing comes out before going in");
  t.key("Enter");
  assert.equal(t.app.core.stage, "room");
  t.press("mod:12");
  const half = t.$("mod12").innerHTML;
  t.run(3);
  assert.notEqual(t.$("mod12").innerHTML, half);
  assert.equal(t.app.core.p[12], 1);
  t.press("mod:12");
  assert.equal(t.app.core.out.filter(Boolean).length, 1);
  assert.match(t.$("mod12").getAttribute("aria-label"), /out$/);
  for (let i = 0; i < 23; i++) t.key("Enter");
  assert.equal(t.app.slowness(), 1);
  assert.equal(t.talk("hello"), "…");
  t.run(3);
  assert.equal(t.app.core.stage, "message");
  assert.match(t.$("caption").textContent, /lights up by itself/);
  t.click("actMain");
  assert.equal(t.app.core.stage, "plate");
  assert.equal(t.app.slowness(), 0);
  assert.match(t.talk("hello"), /Good evening/);
});

/* ---------- chess ---------- */
test("chess: legal moves match the known counts", () => {
  const { app } = boot();
  const perft = (g, d) => (d === 0 ? 1 : app.legal(g).reduce((n, m) => n + perft(app.play(g, m), d - 1), 0));
  assert.equal(perft(app.fromFen(app.START), 3), 8902);
  /* castling both sides, pins and checks */
  assert.equal(perft(app.fromFen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -"), 2), 2039);
  /* en passant that would uncover the king */
  assert.equal(perft(app.fromFen("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -"), 3), 2812);
});
test("chess: from the film's board, bishop takes queen and the knight mates", () => {
  const t = boot();
  t.app.setView("chess");
  assert.equal(t.app.desk64.g.b.join("").length, 25);
  t.square(sq("d1")); t.square(sq("f3"));
  assert.equal(t.app.desk64.g.b[sq("f3")], "B");
  t.timers();
  assert.equal(t.app.desk64.g.b[sq("f3")], "n");
  assert.equal(t.app.desk64.over, "mate-white");
  assert.match(t.$("caption").textContent, /mate/);
  t.square(sq("g1"));
  assert.equal(t.app.desk64.pick, -1);
});
test("chess: the same move said aloud; wrong and doubtful ones are refused", () => {
  const t = boot();
  t.app.setView("chess");
  assert.match(t.talk("king to h8"), /not on the board/);
  assert.match(t.talk("bishop takes queen"), /Bishop takes queen on f3/);
  t.timers();
  assert.equal(t.app.desk64.over, "mate-white");
  t.talk("new game");
  assert.match(t.talk("e2 e4"), /Pawn to e4/);
  assert.match(t.talk("d2d4"), /One moment/);
  t.timers();
  assert.equal(t.app.desk64.g.w, true);
  t.app.desk64.g = t.app.fromFen("4k3/8/8/8/8/8/8/R3K2R w KQ -");
  assert.match(t.talk("rook to d1"), /Rook to d1/);
  t.timers();
  t.app.desk64.g = t.app.fromFen("7k/8/8/8/R7/8/8/R3K3 w - -");
  assert.match(t.talk("rook to a3"), /More than one/);
});
test("chess: played with the arrows and Enter; an empty or black square picks nothing", () => {
  const t = boot();
  t.app.setView("chess");
  t.click("actMain");
  t.app.desk64.cur = sq("e2");
  t.key("Enter");
  assert.equal(t.app.desk64.pick, sq("e2"));
  t.key("ArrowUp"); t.key("ArrowUp"); t.key(" ");
  assert.equal(t.app.desk64.g.b[sq("e4")], "P");
  t.timers();
  t.square(sq("a8")); assert.equal(t.app.desk64.pick, -1);
  t.square(sq("e3")); assert.equal(t.app.desk64.pick, -1);
});
test("chess: a new board set while the computer thinks is left alone", () => {
  const t = boot();
  t.app.setView("chess");
  t.square(sq("d1")); t.square(sq("f3"));
  t.click("actMain");
  t.timers();
  assert.equal(t.app.desk64.g.b.filter(Boolean).length, 32);
  assert.equal(t.app.desk64.g.w, true);
  assert.equal(t.app.desk64.busy, false);
});
console.log(`\n${count} tests passed`);
