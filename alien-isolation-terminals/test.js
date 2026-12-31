"use strict";
/* node alien-isolation-terminals/test.js: the rules, the desks, the board and a whole visit, without a browser. */
const assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const W = require("./world.js"), D = require("./desks.js");
let count = 0; const test = (name, run) => { run(); count++; console.log("ok   " + name); };
const seeded = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
const make = (seed = 7) => W.create(seeded(seed));
const wait = (w, seconds, input = {}) => { for (let i = 0; i < seconds * 30; i++) W.step(w, 1 / 30, input); };
const place = (w, x, y, a, tx, ty, moving = true) => { Object.assign(w.me, { x, y, a }); Object.assign(w.thing, { x: tx, y: ty, moving, path: [], pause: 5, deaf: 0, hunt: 0 }); };

test("the plan is closed, and every place can be reached when the doors are open", () => {
  assert(W.PLAN.every((r) => r.length === W.W)); const w = make(); w.switchDoor = w.power.door = true;
  const d = W.flood(w, Math.floor(W.START.x), Math.floor(W.START.y)); for (const [x, y] of Object.values(W.SPOTS)) assert(d[y * W.W + x] > 0);
  for (let y = 0; y < W.H; y++) for (let x = 0; x < W.W; x++) if (W.cell(x, y) === ".") assert(d[y * W.W + x] >= 0, `${x},${y}`);
});
test("the doors keep the switch room and the lobby shut", () => {
  const w = make(), d = W.flood(w, 2, 15); assert.equal(d[15 * W.W + 23], -1); assert.equal(d[1 * W.W + 12], -1); assert(d[2 * W.W + 1] > 0 && d[2 * W.W + 23] > 0);
});
test("the tracker: a dot in the cone, a quarter beside or behind, nothing when it keeps still or is far", () => {
  const w = make(); place(w, 12.5, 9.5, 0, 16.5, 9.5); let r = W.read(w); assert(Math.abs(r.dot.angle) < 1e-9 && r.side === null); assert.equal(r.near.toFixed(3), (4 * W.SCALE).toFixed(3)); assert(Math.abs(r.dot.at - 4 / W.RANGE) < 1e-9);
  place(w, 12.5, 9.5, 0, 12.5, 7); assert.equal(W.read(w).side, "left"); place(w, 12.5, 9.5, 0, 12.5, 13); assert.equal(W.read(w).side, "right"); place(w, 12.5, 9.5, 0, 9, 9.5); assert.equal(W.read(w).side, "back"); assert.equal(W.read(w).dot, null);
  place(w, 12.5, 9.5, 0, 16.5, 9.5, false); r = W.read(w); assert(r.near === null && !r.dot && !r.side); place(w, 1.5, 9.5, 0, 22.5, 9.5); assert.equal(W.read(w).near, null);
  place(w, 12.5, 9.5, 0, 12.5 + 4 * Math.cos(W.CONE + .02), 9.5 + 4 * Math.sin(W.CONE + .02)); assert.equal(W.read(w).side, "right");
});
test("the figure goes down as it comes near", () => { const w = make(), all = [10, 7, 4, 1].map((d) => { place(w, 8.5, 9.5, 0, 8.5 + d, 9.5); return W.read(w).near; }); assert.deepEqual(all, [...all].sort((a, b) => b - a)); });
test("walls stop the visitor", () => { const w = make(); w.me.a = Math.PI; wait(w, 4, { go: 1 }); assert(w.me.x > 1 && w.me.x < 1.6); });
test("it goes past whoever is still, and finds whoever walks", () => {
  let w = make(); w.power.siren = false; w.tracker = false; place(w, 12.5, 9.5, 0, 14.5, 9.5); w.thing.pause = 0; w.thing.path = [[13, 9], [12, 9], [11, 9]]; wait(w, 3); assert.equal(w.caught, 0); assert(w.events.some((e) => e.kind === "past"));
  w = make(); w.power.siren = false; place(w, 6.5, 9.5, 0, 9.5, 9.5); for (let i = 0; i < 90 && !w.caught; i++) wait(w, 1 / 30, { go: 1 }); assert.equal(w.caught, 1); assert.deepEqual([w.me.x, w.me.y], [W.START.x, W.START.y]); assert(Math.hypot(w.thing.x - w.me.x, w.thing.y - w.me.y) > 6);
});
test("the siren covers steps", () => { const hears = (siren) => { const w = make(); w.power.siren = siren; place(w, 6.5, 9.5, Math.PI, 9.5, 9.5); wait(w, .1, { go: 1 }); return w.thing.hunt > 0; }; assert(hears(false)); assert(!hears(true)); });
test("a lamp goes down where it stands", () => { const w = make(), l = W.LAMPS[5]; w.thing.x = 3; w.thing.y = 15; const full = W.lamp(w, l); w.thing.x = l[0]; w.thing.y = l[1]; assert(W.lamp(w, l) < full / 4); w.power.hall = false; assert.equal(W.lamp(w, l), 0); });
test("the board starts at 9/13 with nothing left, and keeps to its budget", () => {
  const w = make(); assert.equal(W.used(w), 9); assert.equal(W.FEED - W.used(w), 0); assert.equal(W.toggle(w, "lift"), false); assert(!w.power.lift);
  assert(W.toggle(w, "heaters")); assert.equal(W.toggle(w, "lift"), false, "3 is not enough"); assert(W.toggle(w, "lobby")); assert(W.toggle(w, "lift")); assert.equal(W.toggle(w, "door"), false); assert(W.toggle(w, "hall")); assert(W.toggle(w, "door")); assert.equal(W.used(w), 9);
});
test("the desk: drawers, rows, refused, sealed, voice", () => {
  const w = make(), s = D.open("1"); assert.equal(s.level, "row"); assert(D.list(w, s)[0].text.includes(String(w.lockers[0])));
  D.move(w, s, 0, 1); assert.equal(s.row, 1); D.move(w, s, 0, 1); assert.equal(s.row, 1, "the last row"); D.move(w, s, -1, 0); assert.equal(s.level, "tab"); D.move(w, s, 0, 1); D.move(w, s, 1, 0); assert.equal(D.select(w, s), "refused");
  D.pick(w, s, 2); D.select(w, s); assert.equal(D.select(w, s), "play"); assert.equal(s.playing, 0); assert.equal(D.select(w, s), "stop"); D.pick(w, s, 3); assert.equal(D.select(w, s), "sealed"); D.move(w, s, 0, 1); assert.equal(s.tab, 0, "goes round");
  D.openRow(w, s, 0); assert.equal(D.back(s), false); assert.equal(D.back(s), true);
});
test("the keypad: a wrong code, a correction, the right code", () => {
  const w = make(), s = D.open("2"); const type = (t) => [...t].map((d) => D.digit(w, s, d)).pop(); const wrong = w.code === "1234" ? "4321" : "1234";
  assert.equal(type(wrong), "wrong"); assert(s.wrong && !w.store && s.typed === ""); type("9"); assert(!s.wrong); D.digit(w, s, "back"); assert.equal(s.typed, ""); assert.equal(D.digit(w, s, "back"), "back");
  assert.equal(type(w.code), "right"); assert(w.store); assert.equal(D.select(w, s), "door"); assert(w.switchDoor);
});
test("the code is new in each visit, and both halves are written on the desks", () => {
  const seen = new Set(); for (let i = 1; i < 40; i++) { const w = make(i * 977); seen.add(w.code); assert(/^\d{4}$/.test(w.code)); assert(D.content(w, "1").tabs[0].rows[0].text.includes(w.code.slice(0, 2))); assert(D.content(w, "2").tabs[2].rows[0].text.includes(w.code.slice(2))); } assert(seen.size > 30);
});
test("the lift: no power, call, wait, up", () => {
  const w = make(); w.switchDoor = true; Object.assign(w.power, { siren: false, heaters: false, door: true }); w.tracker = false; Object.assign(w.me, { x: 12.5, y: 1.6, a: -Math.PI / 2 }); assert.equal(W.use(w), "L"); assert.equal(w.lift, null);
  W.toggle(w, "lift"); W.use(w); assert(w.lift > 0); assert.equal(W.toggle(w, "lift"), false, "not while it moves"); W.use(w); assert(!w.over); wait(w, 15); assert.equal(w.lift, 0); if (W.reach(w) === "L") { W.use(w); assert(w.over); }
});
/* Goes where the pale bar points, and does what the text on the picture says. */
function visit(seed) {
  const w = make(seed); let t = 0; const step = (i) => { W.step(w, 1 / 30, i); t += 1 / 30; w.events.length = 0; };
  const walk = (at) => { for (const end = t + 240; t < end;) { if (W.reach(w) === at) return; const b = W.bearing(w); step(Math.abs(b) > .16 ? { turn: Math.sign(b) } : { go: 1 }); } assert.fail(`lost on the way to ${at}, seed ${seed}`); };
  walk("1"); W.use(w); assert.equal(w.seated, "1"); W.stand(w); walk("2"); W.use(w); const s = D.open("2"); [...w.code].forEach((d) => D.digit(w, s, d)); D.select(w, s); W.stand(w);
  walk("R"); W.use(w); for (const id of ["heaters", "siren", "lift", "door"]) assert(W.toggle(w, id)); W.stand(w); walk("L"); W.use(w); w.tracker = false; while (w.lift > 0) step({}); walk("L"); W.use(w); assert(w.over); return t;
}
test("a whole visit can be finished by following the bar, whatever moves", () => { for (const seed of [11, 222, 3333, 44444, 555555]) assert(visit(seed) < 420); });
test("no name of the work in what the visitor reads, and no request to another host", () => {
  const files = ["index.html", "style.css", "app.js", "world.js", "desks.js", "deck.js", "tracker.js", "tape.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("alien-isolation-terminals.html", "");
  assert(!/alien|isolation|seegson|weyland|yutani|sevasto|apollo|ripley|torrens|nostromo|lm-link|lockmart|arious|creative assembly|\bsega\b|feral|marlow|verlaine|samuels|7-772|47-cln/i.test(files)); assert(!/https?:\/\/(?!www\.w3\.org)/.test(files));
});
console.log(`${count} tests passed`);
