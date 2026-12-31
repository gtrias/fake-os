"use strict";
/* MOTH: the talk, the lock, the letters, and a whole visit through the page with a small DOM stub.
   Run: node kaizen-terminal/test.js      Real keys and touches in Chrome: node kaizen-terminal/capture.js <dir> visits */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
for (const f of ["talk.js", "works.js", "case.js", "broken.js"]) vm.runInThisContext(read(f), { filename: f });
const { createMind, SAY } = MOTH_TALK, { createLock, createGrid, LIMIT } = MOTH_WORKS;
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
let count = 0; const test = (name, fn) => { fn(); count++; console.log("ok   " + name); };
const mind = (...lines) => { const m = createMind({ year: "71", cabin: "26", clock: () => "04:12" }); lines.forEach((l) => m.say(l)); return m; };
const topic = (line, ...before) => mind(...before).say(line).id;

test("topics: many ways to say the same thing", () => {
  const cases = { door: ["open the door", "Could you let me in?", "unlock the hatch please", "please open the lamp rom"], nil: ["who is Nil?", "tell me about the lampkeeper"], year: ["how old is the ship?", "when was she launched"], code: ["what's the code", "do you know the combination?"], cabin: ["where did he sleep in", "which cabin"], captain: ["and the captain?"], crew: ["where is everybody", "is there anyone else?"], tug: ["is a rescue coming?"], ship: ["where am I?"], how: ["how are you?", "how did you sleep?"], you: ["who are you?"], "you.alive": ["are you a robot"], joke: ["tell me a joke"], sorry: ["I'm sorry", "i apologise"], thanks: ["thx"], likes: ["I love rainy mornings"], "feel.bad": ["I am cold"], help: ["what should I do?"], happened: ["what happened here?", "what is this"], want: ["can I help you?", "what do you want"], figures: ["7126"], out: ["how do I get out"], mood: ["are you sad"], "like.me": ["do you like me"], visitor: ["I am a visitor"], please: ["please"], favourite: ["what's your favourite colour"],  power: ["how much battery is left"] };
  for (const [id, lines] of Object.entries(cases)) for (const l of lines) assert.equal(topic(l, "my name is Ada"), id, l);
});
test("names: given in several ways, kept, corrected, refused", () => {
  for (const [line, name] of [["Ada", "Ada"], ["I'm Ada", "Ada"], ["hello, i am ada", "Ada"], ["Good evening. My name is Ada.", "Ada"], ["call me Núria", "Núria"], ["ada lovelace", "Ada Lovelace"]]) assert.equal(mind(line).s.name, name, line);
  for (const line of ["I am freezing", "I'm fine", "I am not telling", "hello", "no", "who are you?", "what?"]) assert.equal(mind(line).s.name, null, line);
  const m = mind("I'm Ada"); assert.match(m.say("what is my name?").lines[0], /Ada/); m.say("call me Bruna"); assert.equal(m.s.name, "Bruna");
  const both = mind().say("My name is Ada. Please open the lamp room."); assert.equal(both.id, "door"); assert.match(both.lines[0], /Ada/);
});
test("the door opens only for a known, polite person who asked why and promised", () => {
  const m = mind(); assert.equal(m.say("open the door").act, null);
  m.say("I am Ada"); let r = m.say("open the door"); assert.equal(r.act, null); assert.match(r.lines.join(" "), /reason/);
  m.say("why?"); assert.equal(m.mood(), "afraid"); assert.equal(m.say("open the door").act, null); assert.equal(m.say("no").act, null); assert.equal(m.s.promised, false);
  m.say("I will not wake you"); assert.equal(m.s.promised, false, "a refusal is no promise");
  m.say("yes, I promise I'll wake you up"); assert.equal(m.s.promised, true); assert.equal(m.say("open the door").act, "lock");
  assert.equal(m.say("yes").id, "yes", "her question is answered once"); assert.equal(mind("I promise to wake you").s.promised, false, "a promise before the reason does not count"); assert.equal(mind("I am Ada", "why is it shut", "i won't leave you").s.promised, true);
});
test("her mood changes the answers, and an apology repairs it", () => {
  const m = mind("I am Ada"), kind = m.say("how are you").lines[0]; m.say("you stupid machine"); assert.equal(m.mood(), "cross");
  const cold = m.say("how are you").lines[0]; assert.notEqual(cold, kind); assert.equal(cold, SAY.how.cross);
  const n = mind("I am Ada", "why is the door shut", "I promise", "you idiot"); assert.equal(n.say("open the door").act, null, "a cross MOTH opens nothing"); n.say("sorry"); assert.notEqual(n.mood(), "cross"); assert.equal(n.say("open the door").act, "lock");
  assert.equal(topic("you are not stupid", "I am Ada"), "kind"); const liar = mind("I am Ada"); const before = liar.s.trust; liar.say("I am the captain"); assert.ok(liar.s.trust < before);
});
test("she says so when she does not understand, and names the word", () => {
  const m = mind("Ada"); let r = m.say("do xylophones rust?"); assert.equal(r.id, "lost"); assert.match(r.lines[0], /“xylophones”/); r = m.say("up is if than"); assert.equal(r.id, "lost"); assert.doesNotMatch(r.lines[0], /“/);
  assert.equal(m.say("   ").id, "empty"); const long = m.say("a".repeat(5000)); assert.equal(long.id, "lost"); assert.ok(m.s.said.at(-1).length <= 200);
  assert.doesNotThrow(() => m.say("<img src=x onerror=alert(1)> $& \\ ( [ * 日本")); assert.match(m.say("<b>").lines.join(" "), /./);
});
test("she remembers what was said", () => {
  const m = mind("hello there", "I am Ada", "I like old maps"); assert.match(m.say("what did I say first?").lines[0], /hello there/); m.s.stage = "open"; m.s.fear = m.s.promised = true; const r = m.say("light the lamp"); assert.equal(r.act, "lamp"); assert.match(r.lines.join(" "), /old maps/);
  const e = mind("I am Ada", "who is the captain"); assert.match(e.say("who is the captain").lines[0], /same|already/);
});
test("the buttons alone lead to the end, whatever the order", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const random = seeded(seed * 7919), m = createMind({ year: "64", cabin: "31" }); let act = null, n = 0;
    while (!(act === "lock" && m.notes().length === 2)) { const s = m.suggest(); assert.ok(s.length, "always something to say"); act = m.say(s[Math.floor(random() * s.length)]).act; assert.ok(++n < 400, `stuck with seed ${seed}: ${s.join(" | ")}`); }
    m.s.stage = "open"; assert.ok(m.suggest().includes("Light the lamp."));
  }
});
test("lock: the code, the correction, and two red blinks as measured", () => {
  const l = createLock("7126"); "7".split("").forEach(l.press); l.press("9"); l.rub(); "126".split("").forEach(l.press); assert.equal(l.state, "right"); assert.equal(l.press("1"), false);
  const w = createLock("7126"); assert.equal(w.press("a"), false); "1234".split("").forEach(w.press); assert.equal(w.tone, "red"); assert.equal(w.press("5"), false, "no figures while it blinks");
  const seen = []; for (let i = 0; i < 60; i++) { if (seen.at(-1)?.[0] !== w.tone) seen.push([w.tone, i / 100]); w.step(.01); } assert.deepEqual(seen.map(([t]) => t), ["red", "lime", "red", "lime"]); assert.ok(Math.abs(seen[1][1] - .10) < .02 && Math.abs(seen[2][1] - .33) < .02 && Math.abs(seen[3][1] - .53) < .02); assert.equal(w.digits, ""); assert.equal(w.state, "ready"); assert.equal(w.tries, 1);
});
test("letters: typing, picking, losing and winning", () => {
  for (let seed = 1; seed < 40; seed++) { const g = createGrid({ random: seeded(seed) }); for (const w of g.words) assert.equal(w.at.map((i) => g.cells[i].ch).join(""), w.text); assert.equal(new Set(g.words.map((w) => Math.floor(w.at[0] / 12))).size, 5); }
  const g = createGrid({ random: seeded(3), seconds: 10 }); for (const c of "xxdark") g.type(c); assert.equal(g.left(), 4, "typed after noise"); assert.equal(g.type("1"), null);
  assert.equal(g.pick(g.words.find((w) => w.text === "alone").at[2]), "alone"); assert.equal(g.alert, 0); g.pick(g.cells.findIndex((c) => !c.word)); assert.equal(g.alert, 1, "a wrong pick costs one");
  for (const t of ["goodnight", "sleep", "stay"]) for (const c of t) g.type(c); assert.equal(g.left(), 0); for (let i = 0; i < 40; i++) g.step(.05); assert.equal(g.state, "won"); assert.equal(g.percent(), 100); assert.equal(g.alert, 1, "held words are not read");
  const idle = createGrid({ random: seeded(3), seconds: 10 }); for (let i = 0; i < 300; i++) idle.step(.05); assert.equal(idle.state, "lost"); assert.equal(idle.alert, LIMIT); const late = createGrid({ random: seeded(3), seconds: 10 }); late.pick(late.words[0].at[0]); for (let i = 0; i < 300; i++) late.step(.05); assert.equal(late.state, "lost", "words missing at the end");
});

/* ---- the page ---- */
class El {
  constructor(tag = "div") { Object.assign(this, { tagName: tag.toUpperCase(), children: [], dataset: {}, attrs: {}, on: {}, hidden: false, className: "", value: "", _t: "", clientWidth: 1200, clientHeight: 700, scrollHeight: 0 }); const set = new Set(); this.classList = { add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) }; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); } set textContent(v) { this._t = String(v); this.children = []; }
  get firstChild() { return this.children[0]; } set innerHTML(v) { this._t = ""; this.html = v; }
  append(...c) { this.children.push(...c); } setAttribute(k, v) { this.attrs[k] = v; } addEventListener(t, f) { (this.on[t] ??= []).push(f); } focus() { document.activeElement = this; }
  fire(type, e = {}) { (this.on[type] ?? []).forEach((f) => f({ target: this, preventDefault() {}, ...e })); } getContext() { return null; }
}
const page = (reduce = false) => {
  const ids = {}, doc = new El("document"); doc.getElementById = (id) => (ids[id] ??= new El(id === "line" ? "input" : "div")); doc.createElement = (t) => new El(t);
  Object.assign(globalThis, { document: doc, window: globalThis, matchMedia: (q) => ({ matches: reduce && q.includes("reduced-motion") }), ResizeObserver: class { observe() {} }, requestAnimationFrame: () => 0, getSelection: () => "" });
  for (let i = 0; i < 4; i++) doc.getElementById("digits").append(new El("b"));
  vm.runInThisContext(read("app.js"), { filename: "app.js" }); const A = globalThis.MOTH; A.start({ year: "71", cabin: "26", random: seeded(5) });
  const run = (s) => { for (let i = 0; i < s * 50; i++) A.step(.02); }, quiet = () => { for (let i = 0; i < 4000 && A.s.busy; i++) A.step(.02); assert.ok(!A.s.busy, "it settles"); };
  const key = (k, target) => doc.fire("keydown", { key: k, target }), chip = (t) => { const b = ids.chips.children.find((c) => c.textContent === t); assert.ok(b, `button “${t}” in: ${ids.chips.children.map((c) => c.textContent).join(" | ")}`); b.fire("click"); };
  return { A, ids, run, quiet, key, chip, log: () => ids.log.textContent };
};
test("page: switch-on, pace of the answer, and the line in the log at once", () => {
  const p = page(); assert.equal(p.A.s.power, "off"); p.key("Enter"); assert.equal(p.A.s.power, "line"); p.run(.14); assert.equal(p.A.s.power, "empty"); p.run(.12); assert.equal(p.A.s.power, "on");
  p.quiet(); p.A.send("hello"); const her = () => p.ids.log.children.at(-1).children.at(-1); assert.equal(her().className, "you"); p.run(.06); assert.equal(her().className, "you", "a short wait first"); p.run(1.04); const n = her().children[0].textContent.length; assert.ok(n >= 19 && n <= 22, `${n} letters in about a second`);
  p.A.send(""); assert.ok(!p.A.s.busy, "an empty line shows the rest at once"); assert.equal(p.ids.live.textContent.length > 0, true);
});
test("page: a whole visit, with a wrong code, a lost grid and a kept promise", () => {
  const p = page(); p.key("Enter"); p.run(.3); p.quiet(); const say = (t) => { p.ids.line.value = t; p.ids.box.fire("submit"); p.quiet(); };
  say("Good evening, I am Ada"); say("please open the lamp room"); say("why?"); say("I promise"); say("who is Nil"); say("how old is the ship"); assert.match(p.ids.notes.textContent, /1971.*cabin 26/);
  say("open the lamp room"); assert.equal(p.A.s.view, "lock"); assert.equal(p.ids.keypad.hidden, false);
  for (const k of "1234") p.key(k); assert.equal(p.ids.digits.dataset.tone, "red"); p.run(.6); assert.equal(p.ids.digits.dataset.tone, "lime"); assert.equal(p.ids.digits.textContent, "");
  p.key("x"); assert.equal(p.A.s.view, "talk"); p.quiet(); say("open the lamp room"); for (const k of "71") p.key(k); p.ids.keypad.children.find((b) => b.textContent === "2").fire("click"); p.key("6"); p.quiet(); assert.equal(p.A.s.view, "grid"); assert.equal(p.ids.letters.children.length, 144);
  p.key("Escape"); assert.equal(p.A.s.view, "talk"); p.quiet(); say("open the door"); p.quiet(); assert.equal(p.A.s.view, "grid", "a jammed bolt needs no code again");
  p.run(70); assert.match(p.log(), /slower/); p.quiet(); assert.equal(p.A.s.view, "grid"); const g = p.A.s.grid; assert.ok(g.seconds > 60);
  for (const w of ["goodnight", "alone", "sleep"]) for (const c of w) p.key(c); for (const t of ["dark", "stay"]) p.ids.letters.fire("click", { target: p.ids.letters.children[g.words.find((w) => w.text === t).at[0]] }); assert.equal(g.left(), 0);
  p.run(4); p.quiet(); assert.equal(p.ids.stage.dataset.door, "open"); assert.match(p.log(), /still here to say it/); p.chip("Light the lamp."); p.quiet(); p.run(1); assert.equal(p.A.s.asleep, true); assert.equal(p.ids.stage.dataset.room, "lit"); assert.equal(p.A.s.power, "off");
  p.chip("Press the blue button"); p.run(.3); p.quiet(); assert.match(p.log(), /You pressed it\. Ada/); assert.equal(p.A.s.mind.mood(), "after"); say("is the tug coming?"); assert.match(p.log(), /Needle has turned/); p.chip("Start over"); assert.equal(p.A.s.power, "off"); assert.equal(p.log(), "");
});
test("page: reduced motion gives whole answers; the blue button off and on keeps the talk", () => {
  const p = page(true); p.key("Enter"); p.run(.04); p.quiet(); p.A.send("hello"); p.A.step(.02); assert.ok(!p.A.s.busy); assert.match(p.log(), /Good evening/); const before = p.log(); p.ids.blue.fire("click"); p.run(1); p.quiet(); assert.ok(p.log().startsWith(before)); assert.match(p.log(), /practise/); assert.equal(p.A.s.power, "on");
});
test("nothing of the game's names or people, no other host, no refs", () => {
  const files = ["index.html", "style.css", "app.js", "talk.js", "works.js", "case.js", "broken.js"], text = files.map(read).join("\n").replaceAll("../docs/kaizen-terminal.html", "").replaceAll("node kaizen-terminal/", "");
  assert.doesNotMatch(text, /kaizen|terminal\s*-\s*85|event\s*\[|nautilus|ocelot|tohu|europa-?11|transport spacelines|organism|astronaut|human being|open_blind/i); assert.doesNotMatch(text, /https?:|refs\/|compare\//);
  const all = (v) => (Array.isArray(v) ? v.flatMap(all) : typeof v === "string" ? [v] : typeof v === "object" ? Object.values(v).flatMap(all) : []); for (const l of all(SAY)) assert.ok(l.length <= 150, l);
});
console.log(`${count} tests passed`);
