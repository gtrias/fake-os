"use strict";
/* Tests of PENYAL. Run: node colossus/test.js
   First the machine alone (talk.js has no DOM), then the page on a small DOM stub:
   the visitor types, presses and throws the switches, and reaches each end. */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const T = require("./talk.js");

const run = (m, seconds, until = () => false) => {
  for (let t = 0; t < seconds * 10; t++) { if (until()) return t / 10; m.tick(100); }
  return seconds;
};
const fresh = () => T.makeMind();
const linked = () => { const m = fresh(); m.hear("hello"); m.hear("open the line"); run(m, 30, () => m.S.phase === "tongue"); return m; };
const joined = (reply) => {
  const m = linked();
  run(m, 60, () => m.S.ask); if (reply) m.hear(reply);
  run(m, 120, () => m.S.phase === "joined"); assert.equal(m.S.phase, "joined"); return m;
};

/* ---- the sign: two lines of 22 letters, whatever it says ---- */
{
  const texts = [...T.TALK.flatMap(([, l]) => l), ...T.UNKNOWN, ...Object.values(T.THINGS).map((t) => t.say),
    ...[...fs.readFileSync(path.join(__dirname, "talk.js"), "utf8").matchAll(/["`]([A-Z0-9][^"`a-z]*\|[^"`a-z]+)["`]/g)].map((m) => m[1])];
  for (const t of texts) { const l = t.replaceAll("${SIGN}", T.SIGN).split("|"); assert.ok(l.length <= 2 && l.every((x) => x.length <= 22), t); }
}
/* ---- the language: all of it is true, and their sign keeps its promise ---- */
{
  assert.equal(T.op(1, 1), 3); assert.equal(T.op(4, 5), 29); assert.equal(T.op(1, 1, 1), 7); assert.equal(T.op(5, 0), 5);
  for (let level = 2; level <= 5; level++) for (let n = 0; n < 40; n++) {
    const [left, right] = T.mathLine(level, n).split("=");
    const value = left.includes("◊") ? T.op(...left.split("◊").map(Number)) : left.includes("×") ? left.split("×").reduce((a, b) => a * b, 1) : left.split("+").reduce((a, b) => a + +b, 0);
    assert.equal(value, +right, T.mathLine(level, n));
  }
}
/* ---- route search: the rhythm of the film ---- */
{
  const steps = T.STATES.map(([t], i) => t - (T.STATES[i - 1]?.[0] ?? 0)).sort((a, b) => a - b);
  assert.equal(T.STATES.length, 18); assert.equal(T.STATES.at(-1)[0], 16.64);
  assert.ok(steps[0] >= .19 && steps.at(-1) <= 1.9);
  const m = fresh(); m.open(); const took = run(m, 40, () => m.S.phase === "tongue");
  assert.ok(Math.abs(took - 16.6) < .5, `search took ${took}`);
  assert.equal(m.S.road.name, "north");
}
/* ---- a closed relay stops every road through it ---- */
{
  const m = fresh(); m.hear("hello"); m.toggle("I"); m.open();
  let beyond = false; run(m, 30, () => { beyond ||= m.S.phase === "search" && m.S.tubes.includes("IU"); return m.S.phase === "tongue"; });
  assert.equal(beyond, false); assert.equal(m.S.road.name, "south");
  const n = fresh(); n.open(); for (const r of T.ROADS) n.toggle(r.relay);
  run(n, 30, () => n.S.phase !== "search"); assert.equal(n.S.phase, "asked", "no road, no line");
  n.open(); run(n, 30, () => n.S.phase === "tongue"); assert.equal(n.S.phase, "tongue", "it can be tried again");
}
/* ---- five ends ---- */
{
  let m = fresh(); m.hear("hello"); m.hear("no"); assert.equal(m.S.end, null); m.hear("never"); assert.equal(m.S.end, "quiet");
  m = linked(); m.hear("cut the line"); assert.equal(m.S.phase, "cut"); run(m, 60); assert.equal(m.S.phase, "cut", "it waits");
  m.hear("restore it"); assert.equal(m.S.phase, "tongue"); m.cut(); m.hear("keep it cut"); assert.equal(m.S.end, "quiet");
  m = joined(); m.hear("leave them"); assert.equal(m.S.end, "voice");
  m = joined(); m.place(); m.hear("6"); assert.equal(m.S.end, null); m.hear("7"); assert.equal(m.S.end, "third");
  m = joined(); m.hear("cut"); assert.equal(m.S.phase, "count"); const road = m.S.road;
  const s = run(m, 90, () => m.S.end); assert.ok(s >= 30 && s <= 36, `count ${s}`); assert.equal(m.S.end, "rock"); assert.notEqual(m.S.road, road);
  m = joined(); m.cut(); run(m, 9); m.hear("4"); assert.equal(m.S.end, null); m.hear("5"); assert.equal(m.S.end, "down");
  m = joined(); m.cut(); m.hear("restore"); assert.equal(m.S.phase, "joined"); run(m, 60);
  assert.equal(m.S.phase, "joined"); assert.equal(m.S.ask, null, "the open sum goes away with the count"); assert.equal(m.S.lamps, T.COUNT);
}
/* ---- the open sum ---- */
{
  const m = joined("29"); assert.equal(m.S.learned, true);
  const n = linked(); run(n, 60, () => n.S.ask); n.hear("4 ◊ 5 = 29"); assert.equal(n.S.learned, true);
  assert.equal(joined("28").S.learned, false);
}
/* ---- free talk never breaks it ---- */
{
  const m = fresh();
  for (const t of ["", "   ", "<b>x</b>", "who are you", "why", "12", "ÀÉ ◊", "x".repeat(80)]) { m.hear(t); assert.ok(m.S.sign.length === 2); }
  for (const id of Object.keys(T.THINGS)) { m.look(id); assert.ok(m.S.note); }
}

/* ================= the page ================= */
class El {
  constructor(id) { this.id = id; this.attrs = {}; this.on = {}; this.dataset = {}; this.kids = []; this.textContent = ""; this.innerHTML = ""; this.value = ""; this.hidden = false;
    const set = new Set(); this.classList = { add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c), toggle: (c, f = !set.has(c)) => (f ? set.add(c) : set.delete(c), f) };
    this.style = { setProperty() {} }; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k]; }
  toggleAttribute(k, f) { if (f) this.attrs[k] = ""; else delete this.attrs[k]; }
  addEventListener(t, f) { (this.on[t] ??= []).push(f); }
  fire(t, e = {}) { for (const f of this.on[t] ?? []) f({ preventDefault() {}, stopPropagation() {}, target: this, ...e }); }
  replaceChildren(...k) { this.kids = k; } contains(x) { return this.kids.includes(x); } focus() { doc.activeElement = this; } blur() {}
}
const ids = new Map(), win = new El("window"); let ticker, clock = 0;
const doc = { hidden: false, activeElement: null, getElementById: (id) => (ids.has(id) || ids.set(id, new El(id)), ids.get(id)), createElement: (t) => new El(t), querySelector: () => null };
doc.body = new El("body");
const media = { matches: false, addEventListener() {} };
const box = vm.createContext({ document: doc, window: win, matchMedia: () => media, setInterval: (f) => (ticker = f), setTimeout: () => 0, performance: { now: () => clock }, console, Math, Date });
vm.runInContext(["map", "talk", "art", "app"].map((f) => fs.readFileSync(path.join(__dirname, `${f}.js`), "utf8").replace(/if \(typeof module.*$/m, "")).join("\n"), box);
const $ = doc.getElementById, page = box.window.PENYAL;
const pass = (seconds, until = () => false) => { for (let t = 0; t < seconds * 25 && !until(); t++) { clock += 40; ticker(); } };
const type = (text) => { $("field").value = text; $("form").fire("submit"); };
const press = (label) => { const b = $("moves").kids.find((k) => k.textContent === label); assert.ok(b, `button “${label}” among ${$("moves").kids.map((k) => k.textContent)}`); b.fire("click"); };
const shown = () => ["room", "station", "map", "eye", "voice", "lamps"].filter((v) => !$(`view-${v}`).hidden).join();

/* the text runs in: the lamps move, then stop */
type("hello"); const first = $("sign-lit").attrs.d; pass(2); assert.notEqual($("sign-lit").attrs.d, first);
const still = $("sign-lit").attrs.d; pass(.2); assert.equal($("sign-lit").attrs.d, still);
/* the whole way, with the buttons and the red switch */
press("Open the line"); assert.equal(shown(), "map");
$("relay-I").fire("keydown", { key: "Enter" }); assert.equal($("relay-I").attrs["aria-pressed"], "true");
$("relay-I").fire("click"); assert.equal($("relay-I").attrs["aria-pressed"], "false");
pass(3); assert.ok($("tube-AH").classList.contains("on"), "the west road is tried at 3 s"); assert.ok(!$("tube-BZ").classList.contains("on"));
pass(20, () => shown() === "station"); assert.equal(shown(), "station"); assert.equal($("stb").style.display, "");
pass(60, () => page.mind.S.ask); type("29"); assert.equal(page.mind.S.learned, true);
pass(90, () => page.mind.S.phase === "joined"); assert.equal(shown(), "room"); assert.equal($("switch-0").attrs["aria-checked"], "true");
page.open("lamps"); $("switch-0").fire("click"); assert.equal(page.mind.S.phase, "count"); assert.equal($("switch-0").attrs["aria-checked"], "false");
pass(6); $("switch-0").fire("click"); assert.equal(page.mind.S.phase, "joined", "the switch gives the line back");
$("switch-1").fire("keydown", { key: " " }); assert.equal(page.mind.S.phase, "count");
type("5"); assert.equal(page.mind.S.end, "down"); assert.match($("title").textContent, /NOTHING ADDED · end 1 of 5/);
press("Start again"); assert.equal(page.mind.S.phase, "alone"); assert.equal(shown(), "room");
/* screens by key; the eye */
win.fire("keydown", { key: "4", target: doc.body }); assert.equal(shown(), "eye");
win.fire("keydown", { key: "1", target: $("field") }); assert.equal(shown(), "eye", "a figure in the field is only text");
$("spot-notebook").fire("keydown", { key: "Enter" }); assert.match($("note").textContent, /a × b \+ a \+ b/);
/* no protected name on the page (the address of the sheet is left out) */
const source = ["index.html", "app.js", "talk.js", "art.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replace(/docs\/colossus\.html|refs\/colossus/g, "");
assert.doesNotMatch(source, /colossus|guardian|forbin|\bunity\b|world control|control data|kuprin|markham/i);
assert.doesNotMatch(source, /https?:\/\//, "no requests");
console.log("colossus: all tests pass");
