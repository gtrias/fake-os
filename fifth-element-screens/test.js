"use strict";
/* Plays the four screens on a small stand-in for the page: a whole shift of the
   patrol by keyboard, the search against the lost book, the ride, the laboratory,
   the ship, reduced motion, sound off, and the film's names staying out.
   Run: node fifth-element-screens/test.js */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html"), FILES = ["faces.js", "people.js", "app.js", "scan.js", "taxi.js", "lab.js", "ship.js"], src = Object.fromEntries(FILES.map((f) => [f, read(f)]));

/* A face depends only on its entry: each one is drawn and checked in full the first
   time, and not again in every new page. */
const seen = new Map(), once = (name, f, key) => (...a) => { const k = name + key(...a); if (!seen.has(k)) seen.set(k, f(...a)); return seen.get(k); };
const share = (F) => Object.assign(F, { person: once("person", F.person, (c, p) => p.id), cold: once("cold", F.cold, (c, ...a) => a), net: once("net", F.net, (p) => p.id) });

function boot({ calm = false } = {}) {
  const ids = new Map(), heard = [], docOn = {}; let clock = 0, frames = [], active = null; const drawn = new Set();
  /* One function for each name, and a message only for a failure: a frame draws thousands of lines. */
  const calls = new Map(), call = (k) => (...a) => {
    for (let i = 0; i < a.length; i++) if (typeof a[i] === "number" && !Number.isFinite(a[i])) assert.fail(`${k}(${a})`);
    if (k === "fillText") drawn.add(String(a[0]));
    else if (k.endsWith("Gradient")) return { addColorStop() {} };
    else if (k === "createImageData" || k === "getImageData") { const [w, h] = a.slice(-2); return { data: new Uint8ClampedArray(w * h * 4) }; }
  };
  const paint = () => new Proxy({ canvas: null }, {
    get: (o, k) => { if (k in o) return o[k]; let f = calls.get(k); if (!f) calls.set(k, f = call(String(k))); return f; },
    set: (o, k, v) => { if (typeof v === "string" && /NaN|undefined/.test(v)) assert.fail(`${String(k)} = ${v}`); o[k] = v; return true; },
  });
  class El {
    constructor(tag, id = "", main = true) { Object.assign(this, { tagName: tag.toUpperCase(), id, main, children: [], on: {}, attrs: {}, dataset: {}, style: {}, own: "", hidden: false, disabled: false, className: "", clientWidth: 0 }); this.classList = { toggle() {} }; }
    get textContent() { return this.own + this.children.map((c) => c.textContent ?? c).join(""); } set textContent(v) { this.own = String(v); this.children = []; }
    append(...k) { this.children.push(...k); } replaceChildren(...k) { this.children = k; this.own = ""; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(t, f) { (this.on[t] ??= []).push(f); } fire(t, e = {}) { for (const f of this.on[t] ?? []) f({ preventDefault() {}, ...e }); } click() { if (!this.disabled) this.fire("click"); }
    contains(e) { return this.id === "stage" ? !!e?.main : e === this; } focus() { if (!this.hidden) active = this; }
    getContext() { return this.c ??= paint(); } getBoundingClientRect() { return { left: 0, top: 0, width: this.id === "photo" ? 677 : 1280, height: 536 }; }
  }
  const split = html.indexOf("<main");
  for (const m of html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"/g)) { assert.ok(!ids.has(m[2]), "repeated id " + m[2]); ids.set(m[2], new El(m[1], m[2], m.index >= split)); }
  const body = new El("body", "", false), link = new El("a", "link", false);
  const document = { body, get activeElement() { return active ?? body; }, getElementById: (id) => ids.get(id) ?? null, createElement: (t) => new El(t), addEventListener: (t, f) => { docOn[t] = f; } };
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  class AudioContext { constructor() { heard.push("context"); this.currentTime = 0; } resume() {} createOscillator() { return { frequency: param, connect() {}, start() { heard.push("start"); }, stop() {} }; } createGain() { return { gain: param, connect() {} }; } }
  const window = { matchMedia: () => ({ matches: calm }), addEventListener() {}, AudioContext, devicePixelRatio: 1 };
  const page = { share, window, document, performance: { now: () => clock }, requestAnimationFrame: (f) => frames.push(f), cancelAnimationFrame: () => { frames = []; } };
  new Function(...Object.keys(page), FILES.map((f) => src[f]).join("\n") + "\n;window.FACES = FACES; window.PEOPLE = PEOPLE; share(FACES); FILAT.start();")(...Object.values(page));   // a vm context makes Math far slower
  const F = window.FILAT, key = (k) => { let used = false; docOn.keydown({ key: k, preventDefault: () => { used = true; } }); if (!used && k === "Enter" && active?.tagName === "BUTTON") active.click(); return used; };
  const go = (s, dt = 1 / 20) => { for (let t = 0; t < s; t += dt) { clock += dt * 1000; const due = frames; frames = []; for (const f of due) f(clock); } };
  const until = (test, s = 60) => { for (let t = 0; t < s; t += .1) { if (test()) return true; go(.1); } return test(); };
  return { F, q: F.screens, P: window.PEOPLE, faces: window.FACES, $: (id) => ids.get(id), link, heard, drawn, key, go, until, get focus() { return document.activeElement; }, button: (k) => ids.get("keys").children.find((b) => b.dataset.key === k), text: () => ids.get("text").textContent, frames: () => frames.length };
}
const tests = [], test = (name, run) => tests.push([name, run]);

/* Puts the three boxes on the face with the arrow keys. */
function fit(p) { const q = p.q.scan, S = q.S; for (const n of ["hair", "eyes", "mouth"]) { assert.equal(S.on, n); for (let i = 0; S.box[n] !== q.who()[n]; i++) { assert.ok(i < 12); p.key(S.box[n] > q.who()[n] ? "ArrowUp" : "ArrowDown"); } p.key("ArrowRight"); } }

test("fresh visit: the focus is inside the tribute, and Enter takes the picture", () => {
  const p = boot(), S = p.q.scan.S;
  assert.ok(p.$("stage").contains(p.focus)); assert.equal(p.focus.dataset.key, "take");
  const keys = p.$("keys").children; assert.equal(keys[0], p.focus); assert.ok(keys.length > 1 && keys[1].main, "Tab goes to the next button of the tribute");
  p.key("Enter"); assert.equal(S.state, "pick"); assert.equal(p.focus.id, "cat-face");
  p.link.focus(); assert.equal(p.key("ArrowRight"), false); assert.equal(p.key("Enter"), false, "the bar keeps its own keys"); assert.equal(S.state, "pick");
});

test("a whole shift by keyboard: two owners in the book, the third in no file", () => {
  const p = boot(), q = p.q.scan, S = q.S;
  for (const [i, door] of p.P.doors.entries()) {
    assert.equal(S.door, i); const goal = S.order.indexOf(door.owner); while (S.at !== goal) p.key(S.at > goal ? "ArrowLeft" : "ArrowRight"); p.go(1);
    p.key("Enter"); assert.equal(S.state, "pick"); p.key("Enter"); assert.equal(S.state, "mesh"); assert.ok(p.until(() => S.state === "fit")); assert.equal(S.est, -2.612);
    fit(p); p.key("Enter"); assert.equal(S.state, "search"); assert.ok(p.until(() => S.state === "result")); assert.equal(S.est, -1.145);
    assert.equal(S.found?.id ?? null, i < 2 ? door.owner : null); assert.equal(p.$("verdict").textContent, i < 2 ? "FOUND" : "NO NAME");
    p.button("give").click(); assert.equal(S.state, "given"); assert.equal(S.back, i + 1); p.key("Enter");
  }
  assert.equal(S.state, "end"); assert.equal(S.wrong, 0); assert.match(p.text(), /3 things are home again/); p.button("new").click(); assert.equal(S.back, 0); assert.equal(S.state, "camera");
});

test("the search: every person has other numbers, and a loose box gives an unsure answer", () => {
  const p = boot(), q = p.q.scan, S = q.S, code = (x) => [x.hair, x.eyes, x.mouth].join();
  assert.equal(new Set(p.P.book.map(code)).size, p.P.book.length);
  for (const x of p.P.book) assert.deepEqual(Array.from(q.search(x)[2], (y) => y.id), [x.id]);
  for (const x of p.P.others) assert.equal(q.search(x)[2].length, 0);
  p.key("Enter"); p.key("Enter"); p.until(() => S.state === "fit"); const w = q.who(); Object.assign(S.box, { hair: 19, eyes: 21, mouth: 25 }); assert.notEqual(code(w), code(S.box)); p.key("Enter"); p.until(() => S.state === "result");
  assert.equal(S.found.id, "berta", "the book answers the numbers, not the face"); assert.match(p.text(), /not sure/); assert.equal(Object.keys(S.known).length, 0); assert.equal(p.$("keys").children[0].dataset.key, "again");
});

test("the clues of house and boat point to the owner", () => {
  const p = boot(), who = (door, sees) => door.people.map(p.P.get).filter(sees).map((x) => x.id).join(), [a, b, c] = p.P.doors;
  assert.match(a.house.join(" "), /glasses/); assert.match(a.boat.join(" "), /long hair/); assert.equal(who(a, (x) => x.glasses && x.style === "long"), a.owner);
  assert.match(b.house.join(" "), /hair down/); assert.equal(who(b, (x) => x.style !== "bun"), b.owner);
  assert.match(c.boat.join(" "), /without a beard/); assert.equal(who(c, (x) => !x.beard), c.owner); assert.ok(!p.P.book.some((x) => x.id === c.owner));
  p.key("Enter"); p.key("ArrowRight"); assert.equal(p.focus.id, "cat-house"); p.key("Enter"); p.go(.2); assert.match(p.$("body").textContent, /glasses/);
});

test("giving a thing to the wrong person counts, and the shift goes on", () => {
  const p = boot(), S = p.q.scan.S; assert.notEqual(p.q.scan.who().id, p.P.doors[0].owner);
  p.key("Enter"); p.key("Enter"); p.until(() => S.state === "fit"); fit(p); p.key("Enter"); p.until(() => S.state === "result"); p.button("give").click();
  assert.equal(S.wrong, 1); assert.equal(S.back, 0); assert.match(p.text(), /not mine/); p.key("Escape"); assert.equal(S.state, "camera");
});

test("pointer: a tap on a person, a drag on a box", () => {
  const p = boot(), q = p.q.scan, S = q.S, cam = p.$("camera"), pic = p.$("photo"), n = S.at;
  cam.fire("click", { clientX: 145, clientY: 260 }); assert.equal(S.at, n - 1); p.go(1); cam.fire("click", { clientX: 615, clientY: 260 }); assert.equal(S.state, "pick"); p.$("cat-face").click(); p.until(() => S.state === "fit");
  const y = p.faces.line(S.box.mouth) - 25; pic.fire("pointerdown", { clientX: 330, clientY: y }); assert.equal(S.on, "mouth"); pic.fire("pointermove", { clientX: 330, clientY: y + 2 * 50.2 }); assert.equal(S.box.mouth, 25); pic.fire("pointerup"); pic.fire("pointermove", { clientX: 330, clientY: 10 }); assert.equal(S.box.mouth, 25);
});

/* The shortest way to the pier that meets the fewest low bridges. */
function route(q) {
  const D = [[0, 1], [1, 0], [0, -1], [-1, 0]], best = new Map([["0,0", [0, []]]]), todo = [[0, 0]];
  while (todo.length) { const [i, j] = todo.shift(), [n, way] = best.get(`${i},${j}`); D.forEach(([a, b], d) => { const x = i + a, y = j + b, k = `${x},${y}`, m = n + (q.LOW.has(q.edge(i, j, d)) ? 100 : 1); if (x < 0 || y < 0 || x > 5 || y > 4 || (best.has(k) && best.get(k)[0] <= m)) return; best.set(k, [m, [...way, d]]); todo.push([x, y]); }); }
  return best.get(q.PIER.join());
}
function ride(p, ducks) {
  const q = p.q.taxi, S = q.S, way = route(q)[1]; p.F.open("taxi"); assert.equal(S.state, "licence"); p.key("Enter"); assert.equal(S.state, "ready"); assert.match(S.said, /4 points/); p.key("Enter"); assert.equal(S.state, "ride");
  for (const d of way) { assert.ok(p.until(() => S.pos === 0 || S.state !== "ride")); const at = S.at.join(), k = { 0: "ArrowUp", 1: "ArrowRight", 3: "ArrowLeft" }[(d - S.dir + 4) % 4]; assert.ok(k, "no turning back"); p.key(k); assert.equal(S.dir, d); p.until(() => S.warned || S.at.join() !== at); if (S.warned && ducks) p.key("ArrowDown"); p.until(() => S.at.join() !== at || S.state !== "ride"); }
  return S;
}
test("taxi: no way without a low bridge; ducking keeps the points, not ducking costs one", () => {
  const p = boot(), [cost] = route(p.q.taxi); assert.ok(cost > 100 && cost < 200, "one bridge at least, and one is enough");
  const S = ride(p, true); assert.equal(S.state, "end"); assert.equal(S.points, 4); assert.match(p.text(), /4 of 4/);
  const r = ride(boot(), false); assert.equal(r.state, "end"); assert.equal(r.points, 3);
});
test("taxi: a wall does not move the boat, and four bridges end the licence", () => {
  const p = boot(), q = p.q.taxi, S = q.S; p.F.open("taxi"); p.key("Enter"); p.key("Enter"); p.key("ArrowLeft"); assert.equal(S.pos, 0); assert.match(S.said, /wall/); S.points = 1; S.at = [0, 1]; p.key("ArrowUp"); assert.ok(p.until(() => S.state === "lost")); assert.equal(S.points, 0); p.key("Enter"); assert.equal(S.state, "licence"); assert.equal(S.points, 4);
});

test("lab: a wrong name goes away, the right one wakes the animal", () => {
  const p = boot(), q = p.q.lab, S = q.S; p.F.open("lab"); p.key("Enter"); assert.equal(S.state, "draw"); assert.equal(p.key("Enter"), false, "a second Enter is not an answer"); assert.equal(S.wrong.length, 0); p.go(3); assert.ok(S.part > .1 && S.part < .3);
  p.key("1"); assert.deepEqual(Array.from(S.wrong), ["Newt"]); assert.ok(!p.button("is-Newt")); p.key("2"); assert.equal(S.state, "grow"); assert.ok(p.until(() => S.state === "done"));
  for (const x of q.CASES.slice(1)) { p.key("Enter"); p.key("Enter"); q.name(x.name); assert.ok(p.until(() => S.state === "done")); } p.key("Enter"); assert.equal(S.state, "end"); assert.match(p.text(), /per cent/);
});

function steer(p, n) { const q = p.q.ship, S = q.S; p.key(String(n)); assert.equal(S.state, "fly"); for (let i = 0; i < 400 && S.state === "fly"; i++) { const u = S.y + S.v * .35; if (u > 9) p.key("ArrowUp"); else if (u < -9) p.key("ArrowDown"); p.go(.1); } return S; }
test("ship: steered lamps arrive and light the moon; left alone, some are lost", () => {
  const p = boot(), S = p.q.ship.S; p.F.open("ship"); steer(p, 3); assert.equal(S.lit, 3); steer(p, 6); assert.equal(S.lit, 9); assert.equal(S.state, "end");
  const r = boot(), T = r.q.ship.S; r.F.open("ship");
  for (let i = 1; i < 5; i++) { T.lit = T.lost = 0; r.go(1.7); r.key("9"); assert.ok(r.until(() => T.state !== "fly")); assert.ok(T.lost > 0, "the wind matters"); assert.ok(T.lit < 9); }
});

test("reduced motion: no clock runs against the visitor, and everything can be finished", () => {
  const p = boot({ calm: true }), S = p.q.scan.S; p.key("Enter"); p.go(.1); assert.equal(p.$("head").textContent.split("\n").length, 4, "the text is there at once"); p.key("Enter"); p.until(() => S.state === "fit"); p.go(1); assert.equal(p.frames(), 0, "nothing moves while it waits");
  const T = ride(p, true); assert.equal(T.state, "end"); assert.equal(T.points, 4);
  const r = boot({ calm: true }), U = r.q.taxi.S; r.F.open("taxi"); r.key("Enter"); r.key("Enter"); U.at = [0, 1]; r.key("ArrowUp"); r.go(20); assert.ok(U.warned && U.points === 4 && U.at[1] === 1, "the bridge waits for the key"); r.key("ArrowDown"); r.go(1); assert.equal(U.at[1], 2);
  r.F.open("ship"); r.key("3"); const x = r.q.ship.S.x; r.go(5); assert.equal(r.q.ship.S.x, x); r.key("ArrowUp"); assert.ok(r.q.ship.S.x > x);
  r.F.open("lab"); r.key("Enter"); r.button("more").click(); assert.equal(Math.round(r.q.lab.S.part * 100), 40);
});

test("sound: nothing until it is asked for", () => { const p = boot(); p.key("Enter"); p.key("Enter"); p.go(4); assert.deepEqual(p.heard, []); p.$("sound").click(); assert.deepEqual(p.heard.slice(0, 2), ["context", "start"]); assert.equal(p.$("sound").attrs["aria-pressed"], "true"); p.$("sound").click(); const n = p.heard.length; p.key("ArrowUp"); p.go(1); assert.equal(p.heard.length, n); });

test("own names only, and no request to anywhere", () => {
  const p = boot(); for (const s of ["taxi", "lab", "ship"]) { p.F.open(s); p.key("Enter"); p.go(1); }
  const page = html.replace(/<!--[\s\S]*?-->/g, "").replace("../docs/fifth-element-screens.html", ""), code = FILES.map((f) => src[f].replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");
  assert.ok(!/fifth element|korben|dallas|leeloo|zorg|cornelius|multi ?pass|fhloston|mondoshawan|mangalore|ruby rhod|manhattan|stern pro|hyperchol|attack detection|no file|cat scan|\bdistrict\b|besson/i.test(page + code + [...p.drawn].join("\n")));
  for (const [f, s] of [["index.html", html], ["style.css", read("style.css")], ...Object.entries(src)]) assert.ok(!/https?:|fetch\(|XMLHttp|@import|url\((?!mono\.woff|wide\.woff)/.test(s), f);
});

let bad = 0; for (const [name, run] of tests) try { run(); console.log("ok   " + name); } catch (e) { bad++; console.log("FAIL " + name + "\n" + e.stack.split("\n").slice(0, 6).join("\n")); }
console.log(bad ? `${bad} failed` : `fifth-element-screens/test.js: all ${tests.length} passed`); process.exitCode = bad ? 1 : 0;
