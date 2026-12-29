"use strict";
/* node red-dwarf-holly/test.js — the talk, the voice, and the page on a stand-in for the DOM */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const file = (n) => fs.readFileSync(path.join(__dirname, n), "utf8"), SCRIPTS = ["face.js", "voice.js", "story.js", "ship.js", "app.js"];
for (const s of SCRIPTS.slice(0, 4)) vm.runInThisContext(file(s), { filename: s });
const { create, script, words, tidy, topicOf, PLACES, FACTS, CLUES, NEED } = STORY;
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647, all = (n, f) => { for (let i = 1; i <= n; i++) f(create(seeded(i * 7919)), i); };
let count = 0; const test = (name, f) => { try { f(); count++; } catch (e) { e.message = `${name}: ${e.message}`; throw e; } };

/* ---------- the talk ---------- */
const ORDERS = { describe: "Describe it.", turn: "turn left!", brake: "Stop the ship", hail: "say hello to the moon", shut: "Close your eyes", face: "wink", lamp: "turn off your lamp", near: "how far is it?", jump: null, console: null };
const prove = (m, id) => { if (id === "jump") { m.start(); m.stop(); } else if (id === "console") m.ask("moon"); else m.say(ORDERS[id]); };
test("each clue comes from its own order, and any three are enough; two are not", () => {
  const ids = Object.keys(CLUES); assert.deepEqual(ids.sort(), Object.keys(ORDERS).sort());
  for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) for (let c = b + 1; c < ids.length; c++) {
    const m = create(seeded(3)); prove(m, ids[a]); prove(m, ids[b]); prove(m, ids[b]); assert.deepEqual(m.S.clues, [ids[a], ids[b]]); m.say("it is your reflection"); assert.equal(m.S.act, "moon"); prove(m, ids[c]); assert.equal(m.S.clues.length, NEED); m.say("it is your reflection"); assert.equal(m.S.act, "lost");
  }
});
test("it is always certain and always wrong, and the console tells the truth", () => all(400, (m) => {
  const home = PLACES[m.S.home]; assert.ok(FACTS.some((f) => m.S.claim[f] !== home[f])); assert.equal(m.ask("suns").lit, null, "not before it has said something"); m.S.act = "lost"; m.say("what does home look like");
  const truth = {}; for (const f of FACTS) { const { lit } = m.ask(f); truth[f] = lit === "yes" ? m.S.claim[f] : f === "suns" ? 3 - m.S.claim[f] : f === "world" ? ["green", "orange"].find((w) => w !== m.S.claim[f]) : !m.S.claim[f]; }
  assert.deepEqual(PLACES.filter((p) => FACTS.every((f) => p[f] === truth[f])), [home], "what the console says leaves one place");
}));
test("the whole watch can be finished with the offered lines, the console and the box", () => all(60, (m, seed) => {
  const r = seeded(seed); let n = 0; for (const act of ["moon", "lost", "log", "end"]) { m.S.act = act; for (const q of m.suggest()) assert.notEqual(topicOf(tidy(q), act), "lost", q); } m.S.act = "moon"; while (m.S.act !== "end" && n++ < 80) { const ideas = m.suggest(); assert.ok(ideas.length && ideas.length <= 4); if (m.S.act === "lost" && m.S.asked) { for (const f of FACTS) m.ask(f); m.start(); for (let i = 0; m.passing() !== m.S.home; i++) { assert.ok(i < 8, "home comes in the first round"); m.pass(); } m.stop(); assert.equal(m.S.act, "log"); } else m.say(ideas.at(-1) === "Are you sure?" && ideas.length > 1 ? ideas[Math.floor(r() * (ideas.length - 1))] : ideas[0]); }
  assert.equal(m.S.act, "end"); assert.ok(m.report().every(([, v]) => v)); assert.ok(m.S.jumps >= 3);
}));
test("Enter alone, which says the first offered line, gets as far as the box", () => { const m = create(seeded(4)); for (let i = 0; i < 12 && m.S.act === "moon"; i++) m.say(m.suggest()[0]); assert.equal(m.S.act, "lost"); });
test("a wrong place is no loss: the box can start again, and home is never the first to pass", () => all(50, (m) => { m.S.act = "lost"; for (let i = 0; i < 5; i++) { m.start(); assert.notEqual(m.passing(), m.S.home); assert.match(m.stop(), /Not home/); } assert.equal(m.S.act, "lost"); }));
test("before the moon is explained the box never lands at home", () => all(50, (m) => { m.start(); for (let i = 0; i < 9; i++) { assert.notEqual(m.passing(), m.S.home); m.pass(); } }));
test("what people type is understood", () => {
  const moon = { "What moon?": "what", "It's you!": "you", "that's your own reflection": "you", "you're looking at yourself": "you", "there isn't a moon": "you", "thats a miror": "you", "your refection": "you", "Look left": "face.left", "stick your tongue out": "face.tongue", "shut your eyes please": "face.shut", "swich off the light": "lamp", "swerve": "turn", "go around it": "turn", "halt": "brake", "what's it like": "describe", "what colour is it": "describe", "does it have glasses": "describe", "how long have we got?": "when", "are you certain?": "sure", "you are wrong": "sure", "press start": "box.start", "wake everyone up": "crew.wake", "throw the salt out": "salt.out", "who are you": "name", "where are we": "where", "show me": "see.window", "you idiot": "insult", "i'm sorry": "sorry", "how are you?": "how", "my name is Aina": "name.give", "asdf qwer": "lost", "shoot it": "fire", "what should I do": "what" };
  for (const [q, t] of Object.entries(moon)) assert.equal(topicOf(tidy(q), "moon"), t, q);
  for (const [q, t] of Object.entries({ "what does home look like": "home", "how many suns": "home", "describe home": "home", "take us home": "box.start", "stop!": "box.stop", "are you sure": "sure", "open the console": "see.console" })) assert.equal(topicOf(tidy(q), "lost"), t, q);
  for (const [q, t] of Object.entries({ "The truth.": "log.truth", "There was a moon.": "log.moon", "Nothing happened.": "log.none", "write that nothing happened": "log.none" })) assert.equal(topicOf(tidy(q), "log"), t, q);
});
test("patience: it puts the bars on, and any line brings it back", () => { const m = create(seeded(2)); m.say("idiot"); m.say("idiot"); assert.ok(!m.S.bars); assert.match(m.say("idiot"), /\{bars\}$/); assert.ok(m.S.bars); assert.match(m.poke(), /^\{wake\}/); assert.ok(!m.S.bars); assert.equal(m.S.patience, 2); m.say("sorry"); assert.equal(m.S.patience, 3); const n = create(seeded(2)); for (let i = 0; i < 4; i++) n.say("are you sure?"); assert.ok(n.S.bars); assert.match(n.say("sorry"), /So am I/); });
test("choices stay: the salt is thrown once, the shoes add up, the name is kept", () => { const m = create(seeded(2)); m.say("throw the salt"); assert.match(m.say("dump the cargo"), /no more/); m.say("wake the crew"); m.say("wake them again"); assert.match(m.say("my name is Núria"), /Núria/); assert.match(m.say("who am i"), /Núria/); const r = Object.fromEntries(m.report()); assert.match(r.Salt, /Thrown/); assert.match(r.Crew, /2 times/); });

const OPS = new Set(["say", "wait", "mood", "look", "shut", "wake", "lamp", "bars", "view", "next", "ship", "wink", "tongue", "nod"]);
test("no line is empty, too long, or holds an unknown direction, whatever is typed at any time", () => {
  const typed = ["hello", "how are you", "crew", "salt", "clever", "old", "joke", "sing", "tea", "weather", "love you", "thanks", "bye", "yes", "no", "fire", "faster", "in blue", "glasses off", "smile", "box", "monitor", "bridge", "console", "window", "help", "when", "where are we", "who am i", "who are you", "wink", "tongue", "nod", "look left", "look right", "look up", "look down", "stop", "start", "turn", "lamp", "describe", "home", "moon", "hail it", "distance", "sure", "sorry", "idiot", "wake the crew", "throw salt", "xyzzy", "é", "123", "'", "the truth", "my name is", "ship"];
  all(80, (m, seed) => { const r = seeded(seed); if (seed % 2) { m.S.act = "lost"; } for (let i = 0; i < 120; i++) { const line = r() < .1 ? m.poke() : r() < .15 ? m.ask(["moon", ...FACTS][Math.floor(r() * 4)]).line : m.say(typed[Math.floor(r() * typed.length)]); if (line === "") continue; const s = script(line); assert.ok(s.every(([op, a]) => OPS.has(op) && (op !== "wait" || (a > 0 && a < 2))), line); assert.ok(words(line).length < 460 && !/[{}%]|undefined|null|NaN/.test(words(line)), line); m.suggest(); m.goal(); m.notes(); } });
});

/* ---------- the voice and the lips ---------- */
test("lips close on m, b and p, open on a, are round on oo, and rest in a pause", () => {
  const at = (text, id) => { const t = VOICE.read(text), s = t.sounds.find((x) => x.id === id); return VOICE.shape(t, s.at + s.long / 2); };
  for (const c of "mbp") assert.ok(at(`a${c}a`, c)[0] < at(`a${c}a`, "a")[0] / 2, c); assert.ok(at("moon", "oo")[2] > .6); assert.ok(at("see", "ee")[1] > .6); const t = VOICE.read("No. No"), dot = t.sounds.find((s) => s.long > .3); assert.ok(VOICE.shape(t, dot.at + dot.long / 2)[0] < .05);
  assert.ok(t.sounds.every((s, i) => !i || Math.abs(s.at - t.sounds[i - 1].at - t.sounds[i - 1].long) < 1e-9)); const long = VOICE.read("There is a moon in front of us.").end; assert.ok(long > 1.2 && long < 3.2, `a sentence takes ${long} s`);
});
test("a ready pose for each thing it can do, for a browser without WebGL", () => { const { nearest, REST, CELLS } = FACE, near = (p) => nearest({ ...REST, ...p }); assert.equal(near({}), 0); assert.equal(near({ open: .9 }), 2); assert.equal(near({ lidL: 1, lidR: 1 }), 5); assert.equal(near({ lidR: 1 }), 6); assert.equal(near({ open: .75, tongue: 1 }), 9); assert.ok(CELLS[near({ yaw: .3, gazeX: .8 })].yaw > 0); assert.ok(CELLS[nearest({ y: -.8 }, true)].moon); });

/* ---------- the page ---------- */
const drawn = new Set();
function page({ reduce = false } = {}) {
  const byId = {}, keys = [], ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === "canvas" ? {} : (...a) => { if (k === "fillText") drawn.add(String(a[0])); for (const n of a) if (typeof n === "number") assert.ok(Number.isFinite(n), `${String(k)} gets ${n}`); }, set: (o, k, v) => { o[k] = v; return true; } });
  let doc; const el = (tag, id = "") => { const cls = new Set(), e = { tag, id, dataset: {}, style: {}, attrs: {}, children: [], on: {}, hidden: false, value: "", placeholder: "", _t: "", _h: "", width: 0, height: 0,
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }, set textContent(v) { this._t = String(v); this.children = []; }, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = v; }, classList: { toggle: (c, v = !cls.has(c)) => { v ? cls.add(c) : cls.delete(c); }, contains: (c) => cls.has(c) },
    append(...k) { for (const c of k) { c.parent = this; this.children.push(c); } }, replaceChildren(...k) { this.children = []; this._t = ""; this.append(...k); }, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { (this.on[t] ||= []).push(f); }, fire(t) { for (const f of this.on[t] || []) f({ preventDefault() {} }); }, click() { this.fire("click"); }, focus() { doc.activeElement = this; },
    contains(x) { for (; x; x = x.parent) if (x === this) return true; return false; }, querySelector(s) { assert.equal(s, ".verdict"); return this.v ??= el("span"); }, getContext: (k) => k === "webgl" ? null : ctx }; return e; };
  const html = file("index.html"), stack = [el("body")]; for (const m of html.slice(html.indexOf("<body>") + 6, html.indexOf("</body>")).matchAll(/<(\/?)([a-z0-9]+)((?:\s[^>]*)?)>/g)) { if (m[1]) { if (stack[0].tag === m[2]) stack.shift(); continue; } const e = el(m[2], /id="([^"]*)"/.exec(m[3])?.[1]); e.hidden = /\shidden/.test(m[3]); if (e.id) byId[e.id] = e; stack[0].append(e); if (m[2] !== "input") stack.unshift(e); }
  byId.needle = el("g", "needle"); doc = { activeElement: stack.at(-1), getElementById: (id) => byId[id] ?? null, createElement: (t) => el(t), addEventListener: (t, f) => keys.push(f), fonts: { ready: Promise.resolve() } };
  const win = { document: doc, matchMedia: (q) => ({ matches: /reduced/.test(q) && reduce, addEventListener() {} }), addEventListener() {}, requestAnimationFrame: (f) => { win.next = f; }, console, Promise }; win.window = win; vm.createContext(win); for (const s of SCRIPTS) vm.runInContext(file(s), win, { filename: s });
  let now = 100; const go = (s) => { for (let t = 0; t < s; t += .05) { now += 50; win.next(now); } };
  const key = (k) => { let stopped = false; for (const f of keys) f({ key: k, preventDefault() { stopped = true; } }); const e = doc.activeElement; if (stopped) return; if (k === "Enter") e.id === "line" ? byId.box.fire("submit") : e.tag === "button" && e.click(); else if (k.length === 1 && e.id === "line") e.value += k; };
  const type = (t) => { byId.line.focus(); byId.line.value = t; key("Enter"); }; return { C: win.CAPARRUT, byId, doc, go, key, type, inMain: () => byId.stage.parent.contains(doc.activeElement) };
}
test("a fresh visit, no click: the line has the focus, Enter acts in the talk, Tab stays inside the tribute", () => {
  const p = page(); assert.equal(p.doc.activeElement.id, "line"); assert.ok(p.inMain()); assert.ok(!p.C.done); p.key("Enter"); assert.ok(p.C.done, "Enter shows the rest"); assert.match(p.byId.caption.textContent, /There is a moon in front of us/); p.key("Enter"); assert.equal(p.byId.you.textContent, "You: What moon?"); assert.equal(p.doc.activeElement.id, "line");
  const html = file("index.html"), after = html.slice(html.indexOf('id="line"')); assert.match(after, /<button type="submit" id="send">/); assert.ok(after.search(/<button|<a /) < after.indexOf("</main>"), "what Tab reaches next is in the tribute"); assert.ok(html.indexOf("</nav>") < html.indexOf("<main>") && html.indexOf("<main>") < html.indexOf('id="line"'));
});
test("the lips move while it speaks and close when it has finished", () => { const p = page(); let widest = 0; for (let i = 0; i < 60; i++) { p.go(.1); widest = Math.max(widest, p.C.pose.open); } assert.ok(widest > .4, `${widest}`); for (let i = 0; i < 400 && !p.C.done; i++) p.go(.1); assert.ok(p.C.done, "it comes to an end by itself"); p.go(1); assert.ok(p.C.pose.open < .02); });
test("the whole watch by keyboard, on the page", () => {
  const p = page(), { byId, C } = p; p.key("Enter"); p.key("F2"); assert.equal(C.view, "window"); for (const q of ["turn the ship", "close your eyes", "wink"]) { p.type(q); p.go(.4); p.key("Enter"); } assert.equal(byId.notes.children.length, 3); p.type("that is your reflection"); p.key("Enter"); assert.equal(C.view, "monitor"); assert.match(byId.caption.textContent, /It has my glasses on/); p.type("what does home look like"); p.key("Enter"); p.key("F4"); assert.equal(C.view, "console");
  for (const b of byId.keys.children) { b.focus(); p.key("Enter"); C.finish(); assert.match(b.dataset.lit, /yes|no/); } assert.ok(byId.notes.children.every((n) => /^Checked/.test(n.textContent)));
  p.key("F3"); byId.start.focus(); p.key("Enter"); assert.equal(p.doc.activeElement.id, "stop"); for (let i = 0; C.mind.passing() !== C.mind.S.home; i++) { assert.ok(i < 400); p.go(.1); } p.key("Enter"); C.finish(); assert.equal(C.mind.S.act, "log"); assert.equal(C.view, "monitor"); p.type("the truth"); p.key("Enter"); assert.equal(byId.report.hidden, false); assert.equal(byId.entries.children.length, 10); byId.again.click(); assert.equal(C.mind.S.act, "moon"); assert.equal(byId.report.hidden, true); assert.equal(p.doc.activeElement.id, "line");
});
test("a letter typed anywhere goes to the line; Esc goes back to the monitor; every picture and screen draws", () => { const p = page(); p.byId.poke.focus(); p.key("h"); assert.equal(p.doc.activeElement.id, "line"); assert.equal(p.byId.line.value, "h"); for (const v of ["window", "bridge", "console", "monitor"]) { p.C.open(v); p.go(.2); } for (let i = 0; i < 5; i++) { p.C.next(); p.go(.1); } assert.equal(p.C.picture, "flat"); p.C.open("bridge"); p.key("Escape"); assert.equal(p.C.view, "monitor"); p.C.finish(); for (let i = 0; i < 3; i++) { p.type("idiot"); p.key("Enter"); } assert.ok(p.C.bars); p.go(.2); p.byId.poke.click(); p.C.finish(); assert.ok(!p.C.bars); });
test("less motion: an answer comes at once, and the face is still", () => { const p = page({ reduce: true }); p.go(4); assert.ok(p.C.done); assert.match(p.byId.caption.textContent, /comfortable/); const at = JSON.stringify(p.C.pose); p.go(8); assert.equal(JSON.stringify(p.C.pose), at); });
test("sound is off until it is asked for", () => assert.match(file("index.html"), /id="sound" aria-pressed="false"/));

/* ---------- what must not be here ---------- */
test("nothing of the series in the interface, and no request to another place", () => {
  const src = [file("index.html").replace(/\.\.\/docs\/[\w-]+\.html/g, ""), ...SCRIPTS.map(file), file("style.css").replace(/docs\/[\w-]+\.md/g, ""), ...drawn].join("\n"); assert.ok(drawn.size > 3);
  for (const n of ["Red Dwarf", "\\bHolly\\b", "\\bHilly\\b", "Lister", "Rimmer", "Kryten", "\\bthe Cat\\b", "Starbug", "Blue Midget", "Queeg", "\\bGordon\\b", "Hop Drive", "\\bhop\\b", "Hol Rock", "Jupiter", "Mining Corp", "Grant Naylor", "Space Corps", "smeg", "Lovett", "Hayridge", "\\bBBC\\b", "Dave\\b", "UKTV", "6,?000", "\\bI\\.?Q\\b", "three million"]) assert.doesNotMatch(src, new RegExp(n, "i"), n);
  for (const s of ["index.html", "style.css", "fonts.css", ...SCRIPTS]) assert.doesNotMatch(file(s), /https?:\/\/|fetch\(|XMLHttp|@import/, s);
});
console.log(`${count} tests passed`);
