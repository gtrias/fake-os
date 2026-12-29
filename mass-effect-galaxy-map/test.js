"use strict";
/* DOM-stub test for mass-effect-galaxy-map, same approach as wopr/test.js: no jsdom, the
   page has no build step. Covers the astronomy of every world, the notes that leave one
   world, the fuel (the trip can be done, but not without skimming), the four levels with
   keys, mouse and touch, the measured times, survey, wheel, codex, tug, the three ends,
   reduced motion, sound off by default, and that no protected name reaches the interface.
   The real keys, mouse and touch are in capture.js --play.
   Run: node mass-effect-galaxy-map/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const HTML = read("index.html"), CODE = ["trip.js", "texts.js", "sky.js", "art.js", "app.js"];

function open({ reduced = false, stored = null, width = 1280, height = 720 } = {}) {
  const ids = new Map(), listeners = {}, store = new Map(stored ? [["singladura", stored]] : []);
  let now = 0, frames = [], audio = 0, pad = null;
  const pen = { measureText: (t) => ({ width: t.length * 9 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) };
  for (const k of "save restore translate rotate scale setTransform clearRect fillRect fillText beginPath closePath moveTo lineTo arc ellipse rect quadraticCurveTo bezierCurveTo fill stroke clip drawImage".split(" ")) pen[k] = () => {};
  class El {
    constructor(tag, own = {}) { Object.assign(this, { tagName: tag.toUpperCase(), id: own.id || "", own: { ...own }, on: {}, children: [], parent: null, text: "", hidden: "hidden" in own, disabled: false, className: own.class || "", type: "", title: "", width: 0, height: 0, scrollTop: 0, scrollHeight: 100, clientHeight: 100, offsetWidth: 1, style: { setProperty() {} }, classList: { toggle: (k, on) => { this.own["." + k] = on; } } }); }
    get textContent() { return this.text + this.children.map((k) => k.textContent).join(""); }
    set textContent(v) { this.text = String(v); this.children = []; }
    get firstChild() { return this.children[0] || null; }
    appendChild(n) { n.parent = this; this.children.push(n); return n; }
    removeChild(n) { this.children.splice(this.children.indexOf(n), 1); if (n.contains(document.activeElement)) document.activeElement = document.body; n.parent = null; }
    setAttribute(k, v) { this.own[k] = String(v); }
    getAttribute(k) { return this.own[k] ?? null; }
    toggleAttribute(k, on) { if (on) this.own[k] = ""; else delete this.own[k]; }
    addEventListener(t, f) { (this.on[t] ??= []).push(f); }
    fire(t, more = {}) { const e = { target: this, preventDefault() {}, ...more }; for (const f of this.on[t] || []) f(e); }
    click() { if (!this.disabled) this.fire("click"); }
    focus() { if (this.disabled || this.closest("[hidden]")) return; document.activeElement = this; this.fire("focus"); }
    blur() { document.activeElement = document.body; }
    contains(n) { for (; n; n = n.parent) if (n === this) return true; return false; }
    closest(what) { for (let n = this; n; n = n.parent) if (what === "[hidden]" ? n.hidden : n.className.split(" ").includes(what.slice(1))) return n; return null; }
    getBoundingClientRect() { return { left: 0, top: 0, width, height, x: 0, y: 0 }; }
    getContext(kind) { return kind === "2d" ? pen : null; }
  }
  /* The tree of index.html, so that Tab goes the way it does in a browser. */
  const body = new El("body"); let into = body;
  for (const [, shut, tag, rest, alone] of HTML.slice(HTML.indexOf("<body>") + 6, HTML.indexOf("<noscript>")).replace(/<!--[^]*?-->/g, "").matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*?)(\/?)>/gi)) {
    if (shut) { into = into.parent; continue; }
    const e = into.appendChild(new El(tag, Object.fromEntries([...rest.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? ""])))); if (e.id) ids.set(e.id, e); if (!alone) into = e;
  }
  assert.strictEqual(into, body, "every tag of index.html is closed");
  const document = {
    body, createElement: (t) => new El(t), fonts: { load: () => Promise.resolve() },
    getElementById(id) { assert.ok(ids.has(id), "no element with id " + id); return ids.get(id); },
  };
  const every = (n) => [n, ...n.children.flatMap(every)], stops = (n) => !n.disabled && !n.closest("[hidden]") && n.own.tabindex !== "-1" && (n.tagName === "BUTTON" || n.tagName === "A" || n.own.tabindex === "0");
  document.activeElement = document.body;
  const window = {
    matchMedia: () => ({ matches: reduced }), performance: { now: () => now }, requestAnimationFrame: (f) => frames.push(f), devicePixelRatio: 1, navigator: { getGamepads: () => [pad] },
    addEventListener: (t, f) => { listeners[t] = f; }, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, AudioContext: class { constructor() { audio++; } resume() {} },
  };
  const context = vm.createContext({ window, document, console, Math, Promise });
  for (const f of CODE) vm.runInContext(read(f), context, { filename: f });
  const $ = document.getElementById, G = window.SINGLADURA;
  const p = {
    $, G, S: G.S, T: window.TRIP, X: window.TEXTS, store, audio: () => audio, document,
    pass(ms) { for (const end = now + ms; now < end;) { now = Math.min(end, now + 32); const due = frames; frames = []; for (const f of due) f(now); const a = document.activeElement; if (a.disabled || a.closest("[hidden]")) a.blur(); /* as a browser does */ } },
    raw: (e) => listeners.keydown(e),
    down(key) { const target = document.activeElement; let stopped = false; listeners.keydown({ key, target, preventDefault() { stopped = true; } }); if (key === "Enter" && !stopped && target.tagName === "BUTTON") target.click(); }, up: (key) => listeners.keyup({ key }),
    key(key, wait = 1200) { p.down(key); p.up(key); p.pass(wait); },
    tab(back) { p.down("Tab"); const all = every(body), at = all.indexOf(document.activeElement), next = back ? all.slice(0, at).filter(stops).pop() : all.slice(at + 1).find(stops); if (next) next.focus(); else document.activeElement = body; return document.activeElement; },
    mouse(x, y) { $("scene").fire("pointermove", { pointerType: "mouse", clientX: x, clientY: y }); }, click(x, y) { $("scene").fire("click", { pointerType: "mouse", clientX: x, clientY: y }); },
    tap(x, y) { const e = { pointerType: "touch", clientX: x, clientY: y }; $("scene").fire("pointerdown", e); $("scene").fire("pointerup", e); p.pass(1200); },
    pad(v) { pad = v; },
    at: () => [p.S.page, { cluster: p.S.cluster, system: p.S.system, planet: p.S.world }[p.S.page]].filter(Boolean).join(" "),
    place: (id) => G.places().find((q) => q.id === id), spot: (id) => { const q = p.place(id); return G.project(q.x, q.y); },
    enter(id) { $("places").children[G.places().findIndex((q) => q.id === id)].focus(); p.key("a"); },
    begin() { p.key("Enter"); p.pass(8000); },
    travel(cluster, system) { while (p.S.page !== "galaxy") p.key("x"); p.enter(cluster); p.enter(system); p.pass(8000); },
    survey(id) { p.enter(id); p.key("a"); assert.ok(p.S.survey, "survey of " + id); Object.assign(p.S.survey, { x: p.S.survey.spot[0], y: p.S.survey.spot[1] }); G.listen(); p.key("a", 200); },
    skim(id) { p.enter(id); p.key("a", 200); },
  };
  return p;
}
const same = (a, b, why) => assert.deepStrictEqual([...a], [...b], why);

/* ---- the worlds obey their suns ---- */
{
  const { T } = open(), worlds = T.SYSTEMS.flatMap((s) => s.worlds.map((w) => [s, w])).filter(([, w]) => w.type !== "station");
  const near = (a, b, part, why) => assert.ok(Math.abs(a / b - 1) < part, `${why}: ${a} is not ${b}`);
  const sun = { star: { mass: 1, light: 1 } }; near(T.year(sun, { orbit: 5.203 }), 4333, .005, "Jupiter's year in days"); near(T.heat(sun, { orbit: 1, albedo: .3 }), 255, .01, "Earth without its air"); near(T.gravity({ mass: .1074, radius: .532 }), .379, .01, "Mars");
  for (const [s, w] of worlds) {
    const days = T.year(s, w), rock = w.mass / w.radius ** 3; assert.ok(s.worlds.indexOf(w) === 0 || w.orbit > s.worlds[s.worlds.indexOf(w) - 1].orbit, w.name + " is listed from the sun out");
    if (w.type === "gas") assert.ok(rock > .02 && rock < .5, w.name + " is gas"); else assert.ok(rock > .35 && rock < 1.6, w.name + " is rock or ice: " + rock);
    /* what a close orbit does to a day */
    if (w.locked) assert.ok(w.orbit < .5 * s.star.mass ** (1 / 3), w.name + " is close enough to be locked"); else assert.ok(days > 20, w.name + " keeps a day of its own");
    const c = T.heat(s, w) - 273; if (w.type === "ocean" || w.type === "teal") assert.ok(c > 0 && c < 60, w.name + " has a sea at " + c); if (w.type === "ice") assert.ok(c < -40, w.name); if (w.type === "lava") assert.ok(c > 250, w.name);
    if (s.second) assert.ok(s.second.at > 3.3 * Math.max(...s.worlds.map((v) => v.orbit)), "orbits round one sun of a pair are safe in " + s.name);
  }
  for (const s of T.SYSTEMS) { const life = 1e10 * s.star.mass ** -2.5; if (s.star.kind === "blue") assert.ok(life > 1.4e9 && life < 1.7e9, "about a billion and a half years"); if (s.star.kind === "giant") assert.ok(life > 6e9, "old enough for six billion years of ice"); }
  near((2 * Math.PI / 60) ** 2 * 895, 9.81, .005, "one turn a minute, 1,790 m across: one g"); near(4e5 / 42 ** 2, 200, .15, "two hundred full moons"); near(4e5 * .02 / 30 ** 2, 9, .05, "nine full moons");
  const pip = T.world("pip"); near(12 * 365.25 / T.year(T.systemOf("pip"), pip), 700, .1, "seven hundred years at twelve"); near(T.year(T.systemOf("crumb"), T.world("crumb")) * 24, 15, .03, "fifteen hours");
  for (const [, w] of worlds) for (const [k, v] of T.facts(w.id)) assert.ok(!/NaN|undefined/.test(v), w.name + " " + k);
}

/* ---- each note rules something out, and all of them leave one world ---- */
{
  const { T } = open(); same(T.agree([0]), ["wick", "verdet", "pip", "hinge"]); same(T.agree([0, 1]), ["verdet", "pip", "hinge"]); same(T.agree([0, 1, 2]), ["verdet", "hinge"]); same(T.agree([0, 1, 2, 3]), ["hinge"]); assert.ok(T.world("hinge").here);
  /* the rule of the orders: the outermost world of the blue sun, the giant and the pulsar, and there is one of each */
  for (const [kind, n] of [["blue", 1], ["giant", 2], ["pulsar", 3]]) { const s = T.SYSTEMS.filter((x) => x.star.kind === kind); assert.strictEqual(s.length, 1, "one " + kind); assert.strictEqual(s[0].worlds.at(-1).buoy, n); }
  /* every way of jumping, skimming and surveying what matters: possible with all the notes, but not on the first tank */
  const start = T.fresh(), queue = [start], seen = new Set(), ends = []; const copy = (t) => ({ ...t, skimmed: [...t.skimmed], surveyed: [...t.surveyed], notes: [...t.notes] });
  while (queue.length) {
    const t = queue.pop(); assert.ok(t.fuel >= 0 && t.fuel <= T.TANK); if (t.found) { ends.push(t); continue; }
    const add = (u) => { const k = [u.at, u.fuel, [...u.skimmed].sort(), [...u.surveyed].sort()].join("|"); if (!seen.has(k)) { seen.add(k); queue.push(u); } };
    for (const s of T.SYSTEMS) { const u = copy(t); if (T.travel(u, s.id)) add(u); }
    for (const w of T.system(t.at).worlds) { let u = copy(t); if (T.skim(u, w.id)) add(u); u = copy(t); if ((w.buoy || w.here) && T.survey(u, w.id)) add(u); }
  }
  const full = ends.filter((t) => t.notes.length === 4); assert.ok(full.length, "the trip can be done"); assert.ok(full.every((t) => t.skimmed.length), "not without skimming a giant"); assert.ok(full.some((t) => t.fuel >= 2), "with something to spare");
  const t = T.fresh(); assert.ok(!T.survey(t, "hinge"), "no survey from afar"); assert.ok(!T.travel(t, "hearth"), "already here"); t.fuel = 3; assert.ok(!T.travel(t, "latch"), "too far for the tank"); assert.strictEqual(t.fuel, 3);
  assert.ok(T.skim(t, "lowmere") && !T.skim(t, "lowmere"), "one dip each"); assert.strictEqual(t.fuel, 6); assert.strictEqual(T.cost("medlar", "sorb"), 1); assert.strictEqual(T.cost("hearth", "penny"), T.cost("penny", "hearth"));
}

/* ---- the way in, with the measured times ---- */
{
  const p = open(), { $, S } = p; assert.strictEqual(p.at(), "bridge"); assert.match($("subs").textContent, /^Bruna: Morning/); assert.strictEqual($("wheel").children.length, 4);
  p.key("Enter", 0); assert.ok(S.move && !S.talk); p.pass(2450); assert.strictEqual(p.at(), "bridge"); p.pass(3900); assert.strictEqual(p.at(), "bridge", "2.5 s to the hologram and 4 s of loading"); p.pass(700); assert.strictEqual(p.at(), "planet vesper", "it opens where the ship is");
  p.pass(500); assert.strictEqual($("title").textContent, "Port Vesper"); assert.ok(!$("panel").hidden); assert.match($("text").textContent, /two bakeries/); assert.match($("text").textContent, /1,790 m/); assert.ok($("b-a").disabled, "nothing to survey at home");
  p.key("x", 950); assert.strictEqual(p.at(), "system hearth", "a second for each level"); p.key("x"); assert.strictEqual(p.at(), "cluster ropewalk"); p.key("x"); assert.strictEqual(p.at(), "galaxy"); assert.ok($("b-x").disabled, "nothing above the galaxy");
  /* the way in can be cut short */
  const q = open(); q.key("Enter", 100); q.key("Enter", 50); assert.strictEqual(q.at(), "planet vesper");
}

/* ---- the cross: keys, mouse, touch, and what it says ---- */
{
  const p = open(), { $, S } = p; p.begin(); for (let i = 0; i < 3; i++) p.key("x");
  const x = S.cursor.x; p.down("ArrowRight"); p.pass(500); p.up("ArrowRight"); assert.ok(S.cursor.x > x + .3, "an arrow moves it while it is held"); const y = S.cursor.x; p.pass(300); assert.ok(Math.abs(S.cursor.x - y) < .2);
  $("places").children[1].focus(); p.pass(900); assert.strictEqual(S.hot, "verdigris"); assert.match($("under").textContent, /Verdigris: 2 systems/); const c = p.spot("verdigris"); assert.ok(Math.abs(c.x - 640) < 30 && Math.abs(c.y - 385) < 30, "the map turns until the cross is near the middle");
  p.key("Enter"); assert.strictEqual(p.at(), "cluster verdigris"); assert.match($("under").textContent, /oxygen/);
  /* mouse: the place under it is taken, a click goes in; from afar only the sun is known */
  for (let i = 0; i < 80; i++) { const s = p.spot("penny"); p.mouse(s.x, s.y); p.pass(16); } assert.strictEqual(S.hot, "penny"); assert.strictEqual($("under").textContent, "One red giant. 3 cells away."); assert.match($("b-a").children[0].textContent, /Travel\s+−3/);
  same($("cells").children.map((k) => k.className), ["on", "on", "on", "on", "use", "use", "use", "", "", ""], "the cells of the jump are marked");
  const s = p.spot("penny"); p.click(s.x, s.y); assert.strictEqual(S.trip.fuel, 4); assert.strictEqual(S.trip.at, "penny"); p.pass(2900); assert.strictEqual(p.at(), "transit", "dark for 2.5 s, half a second of light, then the ship"); p.pass(3200); assert.strictEqual(p.at(), "system penny");
  $("scene").fire("pointerleave"); p.enter("farthing"); assert.strictEqual(p.at(), "planet farthing"); assert.match($("text").textContent, /181 years/);
  /* touch: one tap points, the second goes in; a drag moves the map */
  const q = open({ width: 360, height: 640 }); q.begin(); for (let i = 0; i < 3; i++) q.key("x"); assert.ok(q.$("stage").own[".narrow"]); let v = q.spot("verdigris"); q.tap(v.x, v.y); assert.strictEqual(q.at(), "galaxy"); assert.strictEqual(q.S.hot, "verdigris"); v = q.spot("verdigris"); q.tap(v.x, v.y); assert.strictEqual(q.at(), "cluster verdigris");
  const before = q.S.cursor.x, move = (t, x) => q.$("scene").fire(t, { pointerType: "touch", clientX: x, clientY: 300 }); move("pointerdown", 250); move("pointermove", 150); move("pointerup", 150); assert.ok(q.S.cursor.x > before + .1, "the map follows the finger");
  /* a game controller */
  const g = open(); g.begin(); const b = [0, 0, 1, 0].map((n) => ({ pressed: Boolean(n) })); g.pad({ buttons: b, axes: [0, 0] }); g.pass(1300); assert.strictEqual(g.at(), "system hearth", "X, once while it is held");
}

/* ---- places can be reached and told apart ---- */
{
  const p = open(); for (const s of p.T.SYSTEMS) { p.G.pose("system", { system: s.id }); const all = p.G.places(); for (const a of all) { const at = p.G.project(a.x, a.y); assert.ok(at.x > -300 && at.x < 1500 && at.y > 60 && at.y < 640, a.name + " is in view or near"); for (const b of all) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > .3, a.name + " and " + b.name); } }
}

/* ---- the whole trip, with keys ---- */
for (const [seat, end, words] of [["ArrowUp", "stay", /Nobody switches it off/], [null, "home", /bakery/], ["ArrowDown", "memory", /nine years later/]]) {
  const p = open(), { $, S } = p; p.begin(); p.travel("verdigris", "penny"); assert.strictEqual(S.trip.fuel, 4); p.skim("tuppence"); assert.strictEqual(S.trip.fuel, 7); assert.match($("text").textContent, /hydrogen on board/); assert.ok($("b-a").disabled); p.key("x");
  /* a survey: the echo grows with the arrows, and a weak one cannot be marked */
  p.enter("farthing"); p.key("a"); assert.ok(S.survey && $("panel").hidden); p.key("a", 50); assert.ok(S.survey, "too faint to mark"); const [tx, ty] = S.survey.spot, faint = S.survey.echo;
  for (const [want, less, more] of [["x", "ArrowLeft", "ArrowRight"], ["y", "ArrowUp", "ArrowDown"]]) { const goal = want === "x" ? tx : ty, k = S.survey[want] > goal ? less : more; p.down(k); for (let i = 0; i < 400 && Math.abs(S.survey[want] - goal) > .008; i++) p.pass(16); p.up(k); }
  assert.ok(S.survey.echo > faint && S.survey.echo >= .9, "the echo is full at the spot"); p.key("a", 200); assert.ok(!S.survey && !$("panel").hidden); same(S.trip.notes, [0, 2]); assert.match($("text").textContent, /eleven days/); assert.strictEqual(S.trip.fuel, 6);
  p.travel("orchard", "medlar"); p.survey("windfall"); p.key("x"); p.skim("perry"); p.travel("ladder", "metronome"); p.survey("tock"); same(S.trip.notes, [0, 2, 1, 3]);
  p.key("y"); p.key("ArrowLeft"); p.key("Enter"); assert.match($("subs").textContent, /Ask away/); while (S.talk) p.key("b");
  p.travel("salt", "latch"); p.survey("hinge"); assert.ok(S.trip.found); p.pass(3600); assert.strictEqual(S.talk.node, "found"); p.key("b"); assert.ok(S.talk, "this one has to be answered");
  if (seat) p.key(seat); p.key("Enter", 1700); assert.strictEqual(p.at(), "end"); assert.strictEqual(S.trip.end, end); assert.match($("closing").textContent, words); assert.match($("closing").textContent, /13 cells used, 4 jumps, 4 worlds surveyed, 4 of 4 notes/);
  /* kept, and then a new trip */
  const q = open({ stored: p.store.get("singladura") }); assert.strictEqual(q.S.trip.end, end); assert.ok(!q.S.talk); $("again").click(); assert.strictEqual(S.trip.fuel, p.T.START); assert.strictEqual(S.talk.node, "hello"); assert.strictEqual(S.trip.end, null);
}

/* ---- out of fuel ---- */
{
  const p = open(), { S, $ } = p; p.begin(); p.travel("verdigris", "penny"); p.travel("verdigris", "patina"); assert.strictEqual(S.trip.fuel, 3); p.survey("verdet"); assert.match($("text").textContent, /No sign of the bird/); p.key("x"); p.survey("bloom"); p.travel("verdigris", "penny"); assert.strictEqual(S.trip.fuel, 0); p.pass(6000); assert.ok(!S.talk, "a giant is here to skim");
  p.skim("tuppence"); p.key("x"); p.travel("orchard", "quince"); p.survey("pip"); assert.strictEqual(S.trip.fuel, 0); p.pass(5200); assert.strictEqual(S.talk.node, "dry", "empty, and nothing to skim"); p.key("b"); assert.ok(S.talk); p.key("Enter"); p.pass(1500);
  assert.strictEqual(p.at(), "planet vesper"); assert.strictEqual(S.trip.fuel, p.T.START); assert.strictEqual(S.trip.tugs, 1); same(S.trip.surveyed, ["verdet", "bloom", "pip"], "what was learned stays"); same(S.trip.skimmed, []);
}

/* ---- the wheel: every talk leads on, and every line has an answer ---- */
{
  const p = open(), { X, S, $ } = p, go = new Set(["bye", "go", "tow", "back"]), used = new Set(["hello", "call", "dry", "found"]);
  for (const [name, n] of Object.entries(X.TALKS)) { const all = [...n.r, ...n.l]; assert.strictEqual(all.length, 6, name + " has six places"); assert.ok(n.r[1] || name === "tow?", name + " has the plain answer on the right"); for (const a of all.filter(Boolean)) { assert.ok(a[1] in X.TALKS || go.has(a[1]) || a[1].slice(4) in X.ENDS, a[1]); used.add(a[1]); } for (const t of [p.T.fresh(), { ...p.T.fresh(), fuel: 0, at: "candle", notes: [0, 1, 2, 3] }, { ...p.T.fresh(), found: true }]) assert.ok(n.say(t).length > 5); }
  for (const name of Object.keys(X.TALKS)) assert.ok(used.has(name), name + " is reached");
  assert.strictEqual(S.talk.pick, "r1", "it starts on the plain answer"); p.key("ArrowLeft"); assert.strictEqual(S.talk.pick, "l1"); p.key("Enter"); assert.strictEqual(S.talk.node, "ask"); assert.strictEqual($("wheel").children.length, 4); $("wheel").children[1].click(); assert.strictEqual(S.talk.node, "buoys");
  p.key("Enter"); p.key("Enter"); assert.strictEqual(S.talk.node, "hello", "back to where the talk began"); p.pass(20000); assert.ok(S.talk, "no time limit");
}

/* ---- the bar at the top keeps its own keys, and its tabs give them back ---- */
{
  const p = open(), { S, $ } = p, link = { tagName: "A", closest: () => link }; let stopped = false; p.raw({ key: "Enter", target: link, preventDefault() { stopped = true; } }); assert.ok(!stopped && S.talk, "Enter on a link of the bar opens the link");
  p.document.activeElement = $("tab-codex"); $("tab-codex").click(); assert.strictEqual(p.at(), "codex"); assert.strictEqual(p.document.activeElement.id, "stage");
}

/* ---- the focus is in the map from the start, without a click, and is never held there ---- */
for (const reduced of [false, true]) {
  const p = open({ reduced }), { $, S } = p, focus = () => p.document.activeElement, home = (why) => assert.strictEqual(focus().id, "stage", why), first = () => { assert.strictEqual(p.tab(), $("places").children[0], "the first Tab goes to the first place"); assert.strictEqual(S.hot, focus().getAttribute("data-place")); };
  home("on load"); assert.strictEqual(p.tab().parent, $("wheel"), "the first Tab: an answer"); p.key("ArrowRight"); home("the arrows turn the wheel"); p.begin(); home("on a world"); assert.strictEqual(p.at(), "planet vesper");
  assert.strictEqual(p.tab().id, "text"); assert.strictEqual(p.tab().id, "b-x"); p.key("Enter"); assert.strictEqual(p.at(), "system hearth"); home("Zoom Out pressed with Enter"); first();
  p.key("x"); home("the place is gone"); p.key("x"); home("galaxy"); first(); p.key("Enter"); assert.strictEqual(p.at(), "cluster ropewalk"); home("cluster"); first(); p.key("Enter"); assert.strictEqual(p.at(), "system hearth"); home("system"); first(); p.key("Enter"); assert.match(p.at(), /^planet/); home("world");
  p.key("x"); first(); assert.strictEqual(p.tab(true).id, "sound", "Shift+Tab goes back to the bar"); p.pass(500); assert.strictEqual(focus().id, "sound", "and stays"); first(); let n = 0; while (focus() !== p.document.body) { assert.ok($("stage").contains(focus()) && n++ < 12, "Tab gets out"); p.tab(); } p.pass(500); assert.strictEqual(focus(), p.document.body, "nothing pulls it back"); assert.strictEqual(p.tab().tagName, "A", "the bar");
  $("b-y").focus(); p.key("Enter"); assert.ok(S.talk); home("the pilot"); const seat = p.tab(); assert.strictEqual(seat.parent, $("wheel")); p.key("Enter"); home("the next line of the talk"); p.key("F3"); assert.strictEqual(p.at(), "codex"); home("the codex"); assert.strictEqual(p.tab(), $("entries").children[0]); p.key("Escape"); home("out of the codex"); assert.match(p.at(), /^system/);
  p.travel("orchard", "medlar"); home("after a jump"); p.enter("windfall"); while (focus().id !== "b-a") p.tab(); p.key("Enter"); assert.ok(S.survey); home("in a survey"); p.G.finish("stay"); p.pass(2000); assert.strictEqual(focus().id, "again"); p.key("Enter"); assert.ok(S.talk); home("a new trip");
}

/* ---- the codex ---- */
{
  const p = open(), { $, S, X } = p, art = read("art.js"); p.key("b"); p.key("c"); assert.strictEqual(p.at(), "codex"); assert.match($("entry").textContent, /Sixty-one years ago/);
  for (const g of X.CODEX) for (const e of g.entries) { assert.ok(new RegExp(`\\b${e.picture}: \\(c\\) =>`).test(art), "a picture for " + e.id); assert.ok((typeof e.text === "function" ? e.text(p.T.fresh()) : e.text).every((l) => l.length > 5)); }
  p.key("ArrowDown"); assert.strictEqual(S.codex.id, "notes"); assert.match($("entry").textContent, /3 notes are still out there/); const suns = $("entries").children.find((b) => b.textContent === "Suns"); assert.match(suns.className, /new/); suns.click(); assert.strictEqual(S.codex.id, "colour"); p.key("x"); assert.ok($("entries").children.every((b) => !/new/.test(b.className)));
  p.key("Escape"); assert.strictEqual(p.at(), "bridge"); p.begin(); p.key("F3"); assert.strictEqual(p.at(), "codex"); p.key("F1"); assert.strictEqual(p.at(), "planet vesper", "and back to the level it covered");
}

/* ---- reduced motion, sound, storage ---- */
{
  const p = open({ reduced: true }); p.key("Enter", 20); assert.strictEqual(p.at(), "planet vesper", "no camera, no wait"); p.key("x", 20); p.key("x", 20); p.key("x", 20); p.enter("verdigris"); p.down("Enter"); p.enter("penny"); assert.strictEqual(p.at(), "system penny"); assert.strictEqual(p.$("scene").style.filter, ""); assert.strictEqual(p.audio(), 0, "silent until asked");
  assert.match(HTML, /id="sound" aria-pressed="false">Sound off/); for (const bad of ["not json", "{}", '{"trip":{"at":"nowhere"}}']) assert.strictEqual(open({ stored: bad }).S.trip.at, "hearth");
}

/* ---- names ---- */
{
  const text = (HTML.replace(/href="\.\.\/docs[^"]*"/, "") + CODE.map(read).join("\n") + read("style.css")).replace(/docs\/mass-effect-galaxy-map\.md/g, "").toLowerCase();
  for (const word of ["mass effect", "bioware", "normandy", "alliance", "citadel", "council", "spectre", "n7", "omni", "mass relay", "prothean", "paragon", "renegade", "mako", "cerberus", "artemis", "serpent nebula", "knossos", "therum", "widow", "sparta", "proteus", "feros", "noveria", "shepard", "liara", "garrus", "tali", "wrex", "mordin", "joker", "anderson", "i should go", "uncharted", "geth", "volus", "krogan", "turian", "asari", "salarian", "quarian", "milky way"]) assert.ok(!new RegExp("\\b" + word + "\\b").test(text), "protected or borrowed: " + word);
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(text), "no address of another host"); for (const [, f] of read("style.css").matchAll(/url\(([^)]+)\)/g)) assert.ok(fs.existsSync(path.join(__dirname, f)));
}

console.log("mass-effect-galaxy-map: all tests pass");
