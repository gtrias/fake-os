"use strict";
/* DOM-stub test, same approach as wopr/test.js: no jsdom, the page has no build step.
   Covers a whole visit with the keyboard from a fresh page, the 81 slips, the three answers, the wrong knock,
   monitors, cards and their holes, pumps, pointer, narrow windows, reduced motion, sound off by default,
   and that no protected name reaches the page.
   Run: node space-1999-moonbase-alpha/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const HTML = read("index.html"), SCRIPTS = ["letters.js", "story.js", "scenes.js", "rooms.js", "app.js"];

const tools = {}, FADE = { addColorStop: (at, c) => { if (!(at >= 0 && at <= 1 && c)) assert.fail(`colour ${c} at ${at}`); } };
/* One page per call, with its own clock. The bar is there too, so that Tab can be seen to stay away from it. */
function open({ calm = false, width = 1200, height = 560 } = {}) {
  const listeners = {}, byId = new Map(); let waiting = [], now = 0, audio = 0, picture = [];
  const document = { body: null, activeElement: null };
  class El {
    constructor(tag) { Object.assign(this, { tagName: tag.toUpperCase(), id: "", attrs: {}, on: {}, children: [], parent: null, textContent: "", className: "", tabIndex: 0, width: 300, height: 150, style: {} }); }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.on[type] ??= []).push(fn); }
    append(...list) { for (const c of list) { c.remove(); c.parent = this; this.children.push(c); } }
    replaceChildren(...list) { for (const c of [...this.children]) c.remove(); this.append(...list); }
    remove() { if (!this.parent) return; this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; if (document.activeElement === this) document.activeElement = document.body; }
    contains(e) { for (; e; e = e.parent) if (e === this) return true; return false; }
    focus() { document.activeElement = this; this.fire("focus"); }
    fire(type, more = {}) { (this.on[type] ?? []).forEach((fn) => fn({ target: this, preventDefault() {}, ...more })); }
    getBoundingClientRect() { return { left: 0, top: 0, width, height }; }
    getContext() { // draws nothing, but notes the text and stops at a number that is not one
      const g = this.pen ??= new Proxy({ measureText: (s) => ({ width: s.length * 10 }), createPattern: () => ({}), fillText: (s) => picture.push(s) }, {
        get: (t, k) => t[k] ?? (tools[k] ??= /^create.*Gradient$/.test(String(k)) ? (...a) => { assert.ok(a.every(Number.isFinite), `${String(k)} ${a}`); return FADE; } : (...a) => { for (const v of a) if (typeof v === "number" && !Number.isFinite(v)) assert.fail(`${String(k)}(${a})`); }),
        set: (t, k, v) => { assert.ok(v !== undefined && !Number.isNaN(v), `${String(k)} = ${v}`); t[k] = v; return true; },
      });
      return g;
    }
  }
  const make = (tag, id, parent) => { const e = new El(tag); e.id = id; parent?.append(e); byId.set(id, e); return e; };
  const body = document.body = document.activeElement = make("body", "body");
  const bar = make("nav", "bar", body);
  for (const [, tag, attrs] of HTML.slice(0, HTML.indexOf("</nav>")).matchAll(/<(a|button)([^>]*)>/g)) { const e = make(tag, /id="([^"]+)"/.exec(attrs)?.[1] ?? /href="([^"]+)"/.exec(attrs)[1], bar); if (tag === "button") e.isButton = true; }
  const mainEl = make("main", "main", body), stage = make("div", "stage", mainEl); make("canvas", "glass", stage); make("div", "spots", stage); make("p", "say", mainEl); make("div", "acts", mainEl); make("p", "know", mainEl); make("summary", "summary", mainEl);
  const all = (e = body) => [e, ...e.children.flatMap(all)];
  document.createElement = (tag) => new El(tag);
  document.getElementById = (id) => { const e = all().find((x) => x.id === id); assert.ok(e, `no element with id ${id}`); return e; };
  const window = {
    devicePixelRatio: 1, performance: { now: () => now }, addEventListener: (type, fn) => (listeners[type] ??= []).push(fn), requestAnimationFrame: (fn) => waiting.push(fn),
    matchMedia: () => ({ matches: calm, addEventListener() {} }),
    AudioContext: class { constructor() { audio++; this.currentTime = 0; this.destination = {}; } resume() {} createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x, start() {}, stop() {} }; } createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x }; } },
  };
  class Path2D { moveTo() {} lineTo() {} arcTo(...a) { assert.ok(a.every(Number.isFinite)); } closePath() {} }
  const context = vm.createContext({ window, document, console, Path2D, Math, Map, Set });
  for (const f of SCRIPTS) vm.runInContext(read(f), context, { filename: f });
  const O = vm.runInContext("NORTHSLOPE", context), $ = document.getElementById;
  const page = {
    O, G: O.G, $, document, body, main: mainEl,
    pass(s) { for (let t = 0; t < s; t += .05) { now += 50; const run = waiting; waiting = []; run.forEach((fn) => fn(now)); } },
    here: () => document.activeElement.id, acts: () => $("acts").children.map((b) => b.id.slice(4)), say: () => $("say").textContent, audio: () => audio, drawn: () => { picture = []; O.paint(); return picture.join(" "); },
    press(key) { // what the browser does with a key: the page first, then the button that has the focus
      let stopped = false; listeners.keydown.forEach((fn) => fn({ key, preventDefault() { stopped = true; } })); if (stopped) return;
      const at = document.activeElement;
      if (key === "Tab") { const stops = all().filter((e) => ["A", "BUTTON", "SUMMARY"].includes(e.tagName) && e.tabIndex >= 0); (stops[stops.indexOf(at) + 1] ?? body).focus(); }
      if ((key === "Enter" || key === " ") && at.tagName === "BUTTON") at.fire("click");
    },
    click(id) { $(id).fire("click"); }, do(id) { assert.ok(page.acts().includes(id), `${id} is not in ${page.acts()}`); page.click(`act-${id}`); },
    go(scene) { O.go(scene); },
    resize(w, h) { width = w; height = h; listeners.resize.forEach((fn) => fn({})); },
    enter(stage) { for (let i = 0; i < 20 && page.G.stage !== stage; i++) page.press("Enter"); assert.equal(page.G.stage, stage); },
  };
  return page;
}
const tests = [], test = (name, run) => tests.push([name, run]);
const same = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m); // values from another context

test("a fresh visit, no click: the first Tab and Enter act inside the tribute, not on the bar", () => {
  for (const calm of [false, true]) {
    let p = open({ calm });
    assert.equal(p.here(), "act-next"); assert.ok(p.main.contains(p.document.activeElement));
    p.press("Enter"); p.press("Enter"); assert.ok(p.G.wall.at >= 1, "Enter turns the page");
    p = open({ calm }); p.press("Tab"); assert.equal(p.document.activeElement.id, "act-skip"); assert.ok(p.main.contains(p.document.activeElement));
    p.press("Enter"); assert.equal(p.G.stage, "ask"); assert.ok(p.main.contains(p.document.activeElement), "and the focus stays in the tribute");
    p = open({ calm }); p.document.activeElement = p.body; p.press("Enter"); assert.ok(p.G.wall.shown === 30 || p.G.wall.at === 1, "also with the focus nowhere");
  }
});

test("a whole visit with the keyboard: ask, read three slips, refuse, knock 2 3 1, card, pumps", () => {
  const p = open(); p.enter("ask"); assert.equal(p.here(), "act-ask-count");
  p.press("Enter"); p.press("F2"); assert.equal(p.here(), "key-7-6"); p.press("Enter"); assert.ok(p.G.panels.busy); p.pass(2);
  assert.ok(p.G.facts.has("waits")); assert.match(p.say(), /Knocks 3 1 4/); assert.match(p.drawn(), /KNOCKS 3 1 4/);
  p.press("ArrowDown"); p.press("ArrowDown"); p.press("ArrowDown"); assert.equal(p.here(), "key-7-8", "the arrows stop at the edge"); p.press("Enter"); p.pass(2); assert.ok(p.G.facts.has("tonight")); p.press("Escape"); assert.equal(p.G.panels.held, false);
  for (let i = 0; i < 4; i++) p.press("ArrowLeft"); for (let i = 0; i < 5; i++) p.press("ArrowUp"); p.press("Enter"); p.pass(2); assert.equal(p.G.facts.size, 3); assert.match(p.$("know").textContent, /3 of 3/);
  p.press("F1"); assert.equal(p.here(), "act-ask-decide"); p.enter("called"); assert.match(p.G.wall.page.join(" "), /THIS NEEDS SOMEBODY WITH HANDS/); assert.ok(p.G.hand.call);
  p.press("Enter"); assert.equal(p.G.scene, "hand"); p.press("Enter"); assert.equal(p.G.stage, "choose"); same(p.acts(), ["do-drill", "do-move", "do-knock"]); assert.equal(p.here(), "act-do-knock"); p.press("Enter"); assert.equal(p.G.stage, "knock");
  const knock = (...groups) => { for (const n of groups) { for (let i = 0; i < n; i++) { p.press(i % 2 ? " " : "Enter"); p.pass(.2); } p.pass(.6); } p.pass(2); };
  knock(2, 2); assert.equal(p.G.end, null); assert.match(p.say(), /That was 2, 2/); knock(6); assert.equal(p.G.end, null); knock(2, 3, 1); assert.equal(p.G.end, "knock");
  p.press("Enter"); assert.equal(p.G.scene, "wall"); assert.match(p.G.wall.page.join(" "), /IT ANSWERED/); p.enter("done"); assert.equal(p.here(), "act-to-cards");
  p.press("Enter"); p.press("Enter"); p.pass(2); assert.ok(p.G.kept); assert.match(p.G.cards.out.text, /^KNOCKED BACK 2 3 1/); p.press("Enter"); assert.equal(p.here(), "act-lamps"); p.press("Enter"); assert.equal(p.here(), "pump-1");
  p.press("Enter"); p.press("Enter"); p.press("Enter"); same(p.G.pumps, [0, 1, 2]); assert.match(p.say(), /All three run/); p.do("restart"); assert.equal(p.G.stage, "open"); assert.equal(p.G.end, null); assert.equal(p.here(), "act-next");
});

test("what is known opens the answers, and there is always one", () => {
  const p = open(); p.enter("ask"); p.do("ask-decide"); p.enter("called"); p.press("F3"); p.press("Enter"); same(p.acts(), ["do-drill", "to-panels"]); p.do("to-panels"); p.click("key-3-3"); p.pass(2); p.press("F3"); assert.ok(p.acts().includes("do-move") && !p.acts().includes("do-knock"));
  for (const end of ["drill", "move"]) { const q = open(); q.enter("ask"); q.click("tab-panels"); q.click("key-3-3"); q.pass(2); q.press("F1"); q.do("ask-decide"); q.enter("called"); q.press("F3"); q.press("Enter"); q.do(`do-${end}`); assert.equal(q.G.end, end); q.do("see-wall"); q.enter("done"); same(q.G.wall.page, q.O.story.ANSWERS[end].wall.at(-1)); for (const s of ["F1", "F2", "F3", "F4", "F5"]) { q.press(s); q.pass(.3); q.drawn(); } }
});

test("81 keys, 81 slips: readable, inside the paper, and all of one story", () => {
  const p = open({ calm: true }), { story } = p.O; p.press("F2"); const plain = new Set();
  for (let c = 0; c < 9; c++) for (let r = 0; r < 9; r++) {
    p.click(`key-${c}-${r}`); const s = p.G.panels.slip; assert.equal(s.lines.length, story.LONG); assert.ok(s.lines.every((l) => l.text.length <= story.WIDE)); assert.ok(s.lines.filter((l) => !l.mark).every((l) => l.text.length === story.WIDE && !l.text.includes(" ")));
    same(s.lines.filter((l) => l.mark).map((l) => l.text), story.TABLE[c][r].split("/")); assert.ok(p.say().includes(s.plain)); plain.add(`${c}${s.plain}`); same(p.O.story.slip(c, r), s);
  }
  assert.equal(p.G.read.size, 81); assert.equal(p.G.slips.length, 6); assert.equal(p.G.facts.size, 3); assert.ok(plain.size > 50);
  // The knock gives back what the drill did in the same shift, from the third on.
  for (let r = 2; r < 8; r++) assert.equal(/DRILL RAN ([\d ]+)/.exec(story.TABLE[0][r])[1], /KNOCKS ([\d ]+)/.exec(story.TABLE[7][r])[1]);
  assert.match(story.TABLE[7][8], /KNOCKS 2 3 1/); p.click("plate-0"); assert.match(p.say(), /shift 9/); p.do("down"); assert.equal(p.G.panels.held, false);
});

test("every page of the wall fits the screen, and every letter exists", () => {
  const { story, letters, scenes } = open().O;
  const pages = [...story.OPENING, story.ASK, ...Object.values(story.QUESTIONS).flatMap((q) => q.pages), ...Object.values(story.ANSWERS).flatMap((a) => a.wall)];
  for (const page of pages) { assert.ok(page.length <= 4); for (const row of page) { assert.ok([...row].every(letters.has), row); const half = (letters.width(row) * 32) / 2; assert.ok(735 - half > scenes.wall.GLASS.x + 20 && 735 + half < scenes.wall.GLASS.x + scenes.wall.GLASS.w - 20, row); } }
});

test("knocks are counted at any speed", () => {
  const { story } = open().O, at = (...gaps) => gaps.reduce((t, g) => [...t, t.at(-1) + g], [0]);
  assert.ok(story.answers(at(200, 800, 200, 200, 800))); assert.ok(story.answers(at(90, 260, 100, 90, 300)), "fast"); assert.ok(story.answers(at(700, 1300, 680, 700, 1400)), "slow");
  assert.ok(!story.answers(at(300, 300, 300, 300, 300))); assert.ok(!story.answers(at(200, 200, 800, 200, 800))); assert.ok(!story.answers(at(200, 800, 200, 200))); assert.ok(!story.answers(at(200, 800, 200, 200, 800, 200))); assert.ok(!story.answers([0]));
});

test("the holes of a card are its words", () => {
  const { story } = open().O; assert.equal(story.punch("").length, 80); same(story.punch("AJS0.-")[0], [12, 1]); same(story.punch("AJS0.-").slice(1, 6), [[11, 1], [0, 2], [0], [12, 3, 8], [11]]);
  for (const a of Object.values(story.ANSWERS)) { const s = a.card.join(" "); assert.ok(s.length <= 80, s); assert.ok([...s].every((ch, i) => ch === " " || story.punch(s)[i].length), s); }
  const p = open({ calm: true }); p.press("F5"); for (const [id, text] of [["slips", /0 OF 81/], ["water", /11 SHIFTS/], ["answer", /NO ANSWER YET/]]) { p.click(`card-${id}`); assert.match(p.G.cards.out.text, text); assert.ok(p.drawn().length > 100); }
  p.do("lamps"); p.click("pump-1"); same(p.G.pumps, []); assert.match(p.say(), /no water/); p.G.end = "move"; p.click("pump-1"); p.click("pump-3"); same(p.G.pumps, [], "a wrong order stops them");
});

test("monitors: every key does what it says, and holding a trace lets you count", () => {
  const p = open(); p.press("F4"); const M = p.G.monitors, { PICTURES } = p.O.scenes.monitors;
  for (const tube of ["left", "right", "upper", "lower"]) for (let i = 1; i <= PICTURES[tube].length; i++) { p.click(`mon-${tube}-next`); assert.equal(M.at[tube], i % PICTURES[tube].length); p.drawn(); }
  p.click("mon-left-prev"); assert.equal(M.at.left, PICTURES.left.length - 1); p.click("mon-left-power"); assert.ok(M.off.left); p.drawn(); p.click("mon-left-power"); assert.ok(!M.off.left);
  p.pass(3); p.do("hold"); assert.ok(M.hold % 6 > 5.4); assert.ok(p.G.facts.has("tonight")); assert.match(p.say(), /2 knocks, 3, and 1/); p.do("hold"); assert.equal(M.hold, null);
});

test("time alone turns the pages; with reduced motion nothing moves by itself", () => {
  const p = open(); p.pass(1); assert.ok(p.G.wall.shown > 15 && p.G.wall.shown < 30, "20 letters a second"); p.pass(25); assert.equal(p.G.stage, "ask"); const before = JSON.stringify([...p.G.squares]); p.pass(20); assert.notEqual(JSON.stringify([...p.G.squares]), before); assert.ok(p.G.squares.size < 16);
  const q = open({ calm: true }); assert.equal(q.G.wall.shown, 30); const squares = JSON.stringify([...q.G.squares]); q.pass(30); assert.equal(q.G.wall.at, 0); q.press("Enter"); q.press("Enter"); assert.match(q.G.wall.page.join(" "), /DO WE DRILL ON/); assert.equal(q.G.stage, "open", "the last page can be read"); q.press("Enter"); assert.equal(q.G.stage, "ask"); assert.equal(JSON.stringify([...q.G.squares]), squares); assert.equal(q.G.blink, true);
});

/* Every thing that moves, as a way to start it. The visit is at its end, so that "Begin again" is there. */
const over = (p, end = "knock") => { p.G.facts.add("tonight"); p.G.facts.add("other"); Object.assign(p.G, { stage: "done", end, kept: true }); p.go("wall"); };
const MOVING = {
  "a page of the opening": () => {},
  "a page of an answer": (p) => { over(p); p.do("again"); },
  "the pages that refuse": (p) => { p.do("skip"); p.do("ask-decide"); },
  "the call of the hand set": (p) => { p.do("skip"); p.do("ask-decide"); p.enter("called"); },
  "the yard": (p) => { over(p); p.do("outside"); },
  "the knock on the wall": (p) => { p.do("skip"); p.pass(8.9); },
  "the printer": (p) => { over(p); p.go("panels"); p.click("key-7-6"); },
  "a slip in the hand": (p) => { over(p); p.go("panels"); p.click("key-3-3"); p.pass(1.6); },
  "an old slip while another is printed": (p) => { over(p); p.go("panels"); p.click("key-3-3"); p.pass(1.6); p.click("key-7-6"); p.pass(.3); p.click("plate-0"); },
  "the voice": (p) => { over(p); p.go("hand"); p.click("tube"); },
  "half a knock": (p) => { over(p); p.G.stage = "choose"; p.go("hand"); p.do("do-knock"); p.do("tap"); p.pass(.2); p.do("tap"); },
  "a right knock, not yet heard": (p) => { over(p); p.G.stage = "choose"; p.go("hand"); p.do("do-knock"); for (const n of [2, 3, 1]) { for (let i = 0; i < n; i++) { p.do("tap"); p.pass(.1); } p.pass(.5); } assert.equal(p.G.stage, "knock"); },
  "the traces": (p) => { over(p); p.go("monitors"); p.do("hold"); p.do("hold"); },
  "the card": (p) => { over(p); p.go("cards"); p.do("card"); },
  "a second card after the first": (p) => { over(p); p.go("cards"); p.do("card"); p.pass(1.2); p.do("down"); p.click("card-water"); },
  "a card in the hand": (p) => { over(p); p.go("cards"); p.do("card"); p.pass(1.2); },
  "the pumps": (p) => { over(p); p.go("cards"); p.do("lamps"); p.click("pump-1"); },
};
const state = (p) => JSON.stringify([p.G, p.say(), p.$("know").textContent, p.acts(), p.here()], (k, v) => (Object.prototype.toString.call(v) === "[object Set]" || Object.prototype.toString.call(v) === "[object Map]" ? [...v] : v));

test("Begin again in the middle of anything is a first visit, at that moment and after it", () => {
  const LATER = [0, .5, 2, 9], first = open(), wanted = LATER.map((s) => { first.pass(s); return state(first); });
  assert.ok(first.G.rhythm.taps.length, "the time is long enough for the knock of the wall");
  for (const [name, start] of Object.entries(MOVING)) for (const into of [0, .4]) {
    const p = open(); start(p); p.pass(into); const at = `${name}, ${into} s`;
    if (p.acts().includes("restart")) p.do("restart"); else p.O.restart();
    LATER.forEach((s, i) => { p.pass(s); assert.equal(state(p), wanted[i], `${at}, then ${s} s`); });
  }
});

test("leaving a place stops what moves there, and nothing of it is told in the next one", () => {
  for (const [name, start] of Object.entries(MOVING)) for (const to of ["wall", "panels", "hand", "monitors", "cards"]) {
    const p = open(); start(p); p.pass(.4); if (p.G.scene === "wall" || p.G.scene === to) continue;
    p.go(to); const said = p.say(), { stage, end, kept } = p.G; assert.ok(!p.G.panels.busy && !p.G.panels.held && !p.G.cards.down && !p.G.cards.out && !p.G.knock.at.length, `${name} to ${to}`);
    p.pass(3); assert.equal(p.say(), said, `${name} to ${to}`); same([p.G.stage, p.G.end, p.G.kept], [stage, end, kept]);
  }
  const p = open(); over(p); p.go("cards"); p.do("card"); p.pass(.4); p.do("lamps"); p.pass(3); assert.ok(!p.G.cards.held, "no card over the lamps"); p.do("lamps"); p.do("card"); p.pass(1.2); assert.ok(p.G.cards.held, "and it can be asked for again");
  const q = open(); over(q); q.go("panels"); q.click("key-7-6"); q.pass(.4); q.do("back"); q.pass(3); assert.ok(q.G.panels.far && !q.G.panels.held); assert.equal(q.G.read.size, 0);
});

test("pointer: the screen, a key, the wall from afar, the hand set", () => {
  const p = open(); for (let i = 0; i < 12 && p.G.stage === "open"; i++) p.click("screen"); assert.equal(p.G.stage, "ask"); p.click("tab-panels"); p.do("back"); assert.ok(p.G.panels.far); p.drawn(); p.click("near"); assert.ok(!p.G.panels.far); p.click("key-0-0"); p.pass(2); p.$("stage").fire("pointerdown", { target: { id: "glass" } }); assert.equal(p.G.panels.held, false);
  p.click("tab-wall"); p.do("outside"); assert.ok(p.G.wall.picture); p.click("screen"); assert.ok(!p.G.wall.picture); p.click("tab-hand"); p.click("tube"); assert.ok(p.G.hand.on); p.click("tube"); assert.ok(!p.G.hand.on);
});

test("360 px: the picture goes to the part that is used", () => {
  const p = open({ width: 360, height: 340 }); p.press("F2"); assert.equal(p.G.part, "keys"); p.do("turn"); assert.equal(p.G.part, "printer"); p.$("key-0-0").focus(); assert.equal(p.G.part, "keys"); const px = parseFloat(/width:([\d.]+)px/.exec(p.$("key-0-0").style.cssText)[1]); assert.ok(px >= 30, `a key is ${px} px`);
  p.press("F4"); assert.equal(p.G.part, "left"); p.do("turn"); assert.equal(p.G.part, "traces"); p.do("turn"); assert.equal(p.G.part, "right"); p.press("F5"); p.do("lamps"); assert.equal(p.G.part, "lamps"); p.drawn(); p.resize(1200, 560); assert.equal(p.G.part, "lamps"); p.drawn();
});

test("sound is off until it is asked for", () => { const p = open(); p.enter("ask"); p.pass(20); assert.equal(p.audio(), 0); p.click("sound"); assert.equal(p.audio(), 1); assert.equal(p.$("sound").getAttribute("aria-pressed"), "true"); p.press("F2"); p.press("Enter"); p.pass(2); p.click("sound"); assert.equal(p.$("sound").getAttribute("aria-pressed"), "false"); });

test("no protected name, no outside request, no film frame", () => {
  const files = ["index.html", "style.css", ...SCRIPTS], own = files.map((f) => read(f).replace("../docs/space-1999-moonbase-alpha.html", "")).join("\n");
  assert.doesNotMatch(own, /space:? ?1999|moonbase|\balpha\b|main mission|command cent(re|er)|\beagle|com+lock|\bx5\b|exodus|\bitc\b|group three|gerry|anderson|shout|koenig|helena|russell|bergman|kano|morrow|sandra|ouma|\bmaya\b|\btony\b|landau|\bbain\b|\bmorse\b|panasonic|metamec|space models|\bibm\b|barry gray|human decision|decision required|lunar time|red alert/i);
  assert.doesNotMatch(own, /https?:|refs\/|compare\/[a-z_]+\.(jpg|png)|<img|url\(/i);
  assert.match(HTML, /<link rel="stylesheet" href="style\.css">\s*<link rel="stylesheet" href="\.\.\/site\/bar\.css">/); assert.match(HTML, /<body>\s*(<!--.*?-->\s*)?<nav class="site-bar"/s);
});

let failed = 0;
for (const [name, run] of tests) try { run(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n${e.stack.split("\n").slice(0, 6).join("\n")}`); }
console.log(failed ? `${failed} failed` : `all ${tests.length} passed`); process.exitCode = failed ? 1 : 0;
