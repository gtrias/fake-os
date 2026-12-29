"use strict";
/* node martian-hermes/test.js: the way home without a browser, the drawings as text, and the protected names. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const CORE = require("./core.js"), SHIP = require("./ship.js"), FIELD = require("./field.js"), GROUND = require("./ground.js");
let count = 0; const test = (name, f) => { f(); count++; console.log("ok   " + name); };
const run = (g, until, max = 200) => { let t = 0; while (!until(g.S) && t < max) { g.step(.05); t += .05; } assert.ok(until(g.S), `not reached in ${max} s, phase ${g.S.phase}`); return t; };
const still = (S) => !S.queue.length && !S.shot && S.at === S.goal;
const steer = (g) => { for (let i = 0; i < 40; i++) { const { toX, toY } = g.S; if (Math.abs(toX) >= .06) g.burn(toX > 0 ? "right" : "left"); else if (Math.abs(toY) >= .06) g.burn(toY > 0 ? "down" : "up"); else return; } assert.fail("cannot be centred"); };
const said = (word) => { const g = CORE.create(); g.spell(word); run(g, still); return g; };

test("two signs are one letter, both ways", () => {
  assert.deepEqual(CORE.encode("go"), [4, 7, 4, 15]);
  for (const ch of "ABCXYZ0189 ?!") assert.equal(CORE.letter(CORE.hex(ch)), ch);
  assert.equal(CORE.clean("  olá, wörld & friends "), "OL WRLD");
});
test("the pictures arrive line by line, one sign after another", () => {
  const g = CORE.create(); g.spell("GO"); run(g, (S) => S.shot); assert.equal(g.S.shot.place, 4);
  const seen = []; for (let i = 0; i < 6; i++) { g.step(.05); seen.push(g.S.shot.lines); } assert.ok(seen.every((v, i) => !i || v > seen[i - 1]) && seen.at(-1) < CORE.LINES);
  run(g, still); assert.deepEqual(g.S.photos.map((p) => p.place), [4, 7, 4, 15, CORE.BOARD]);
});
test("GO makes the pod lift off, and the last picture is her answer", () => { const g = said("go"); assert.equal(g.S.phase, "climb"); assert.match(g.S.photos.at(-1).board.join(" "), /GO IT IS/); });
test("other words get an answer and do not launch", () => { for (const [w, r] of [["HI", /HI THERE/], ["PASTA", /I READ PASTA/]]) { const g = said(w); assert.equal(g.S.phase, "spell"); assert.match(g.S.board.join(" "), r); assert.equal(g.spell("GO"), true); } });
test("by hand: four pictures of signs are enough", () => { const g = CORE.create(); for (const s of [4, 7, 4, 15]) { assert.ok(g.aim(s)); run(g, (S) => S.at === S.goal); assert.ok(g.shoot()); run(g, (S) => !S.shot); } run(g, (S) => S.phase === "climb"); });
test("by hand: a missing sign is told, and the word starts again", () => { const g = CORE.create(); g.take(4); run(g, still); g.take(CORE.BOARD); run(g, still); assert.match(g.S.board.join(" "), /ONE SIGN MISSING/); assert.equal(g.S.digits, ""); });
test("nothing is taken while the camera is busy; an empty word sends nothing", () => { const g = CORE.create(); assert.equal(g.spell("  ¡¿ "), false); g.spell("GO"); assert.equal(g.spell("HI"), false); assert.equal(g.take(3), false); run(g, (S) => S.shot); assert.equal(g.aim(9), false); });
test("the camera takes the short way round", () => { const g = CORE.create(); g.aim(2); assert.ok(run(g, (S) => S.at === 2) < .8); });
const flying = () => { const g = said("GO"); run(g, (S) => S.phase === "steer"); return g; };
test("the pod waits at 40 m for as long as it is off the cross or a clamp is shut", () => {
  const g = flying(); for (let i = 0; i < 2000; i++) g.step(.05); assert.equal(g.S.range, CORE.HOLD); assert.equal(g.S.phase, "steer");
  steer(g); for (let i = 0; i < 100; i++) g.step(.05); assert.equal(g.S.range, CORE.HOLD); g.clamp("L"); for (let i = 0; i < 100; i++) g.step(.05); assert.equal(g.S.range, CORE.HOLD);
  g.clamp("R"); run(g, (S) => S.phase === "clamps"); assert.equal(g.S.range, 0);
});
test("each thruster moves the pod in the picture, never out of it", () => { const g = flying(); const x = g.S.toX; g.burn("right"); assert.ok(g.S.toX < x); for (let i = 0; i < 50; i++) g.burn("left"); assert.equal(g.S.toX, 1); });
test("both clamps catch it; one is not enough; nothing opens after", () => {
  const g = flying(); g.clamp("L"); g.clamp("R"); steer(g); run(g, (S) => { steer(g); return S.phase === "clamps"; }); g.clamp("R"); assert.equal(g.S.phase, "clamps"); g.clamp("L"); assert.equal(g.S.phase, "home"); assert.equal(g.clamp("L"), false); run(g, (S) => S.lock === 1); assert.equal(g.stage(), 3); assert.match(g.task(), /Caught/);
});
test("thrusters before the pod is up do nothing to it", () => { const g = CORE.create(), x = g.S.toX; assert.equal(g.burn("left"), false); assert.equal(g.S.toX, x); });

const page = () => ({ game: CORE.create().S, slow: 3, feed: 2, valves: Array(8).fill(true), course: 134.5, levers: Array(8).fill(true), level: Array(8).fill(50), engine: Array(12).fill(false).map((_, i) => i === 3 || i === 4), fc: [true, false], burnt: 0, cam: 0, days: 0, entries: [], entry: "", hour: 0, probe: [500, 300], turn: 0, band: 1, rover: { x: 330, y: 196, goal: 3, gear: 2, speed: 0, yaw: 0, air: 0 }, eye: "C1", power: 100, when: 50, orbit: 0, dish: Array(6).fill(false), keys: Array(12).fill(true) });
const screens = { ...Object.fromEntries(["scheme", "approach", "flight"].map((k) => [k, SHIP[k]])), ...Object.fromEntries(["weather", "soil", "rover", "wall", "diary"].map((k) => [k, FIELD[k]])) };
let words = "";
test("every screen draws in every phase, without a broken number, and its controls are inside", () => {
  for (const [name, s] of Object.entries(screens)) for (const phase of ["spell", "climb", "steer", "clamps", "home"]) for (const cam of [0, 1, 2]) {
    const S = page(); S.game.phase = phase; S.cam = cam; if (phase === "home") { S.game.range = 0; S.game.lock = 1; } const svg = s.draw(S) + s.live(S); words += svg.replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `${name} ${phase}`); for (const [x, y, w, h] of s.hits) assert.ok(x >= 0 && y >= 0 && x + w <= s.size[0] && y + h <= s.size[1], name);
  }
});
test("a lever down lights its warning, and it goes off again", () => { const S = page(); assert.deepEqual(SHIP.warnings(S), []); S.levers[1] = false; assert.deepEqual(SHIP.warnings(S), [1]); S.levers[1] = true; assert.deepEqual(SHIP.warnings(S), []); });
test("the wind passes the abort speed at the den only later in the sol", () => { assert.ok(FIELD.at(0, FIELD.DEN) < 150); assert.ok(FIELD.at(24, FIELD.DEN) >= 150); });
test("the receiver: windows as measured, the newest picture on top", () => {
  assert.deepEqual(GROUND.SLOTS.wall.board, [464, 70, 383, 315]); const photos = Array.from({ length: 14 }, (_, i) => ({ n: i + 1, place: i, lines: 100, board: i === 13 ? ["A"] : null })), shot = { n: 15, place: 4, lines: 20, board: null };
  for (const slots of Object.values(GROUND.SLOTS)) { const out = GROUND.arrange(photos, shot, slots); assert.equal(out.at(-1)[1], shot); assert.equal(new Set(out.map(([s]) => s)).size, out.length); }
});
test("no protected name in the interface", () => {
  const src = ["index.html", "app.js", "core.js", "ground.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replace(/\.\.\/docs\/[\w-]+\.html/g, "") + words + JSON.stringify(CORE.REPLIES);
  for (const n of ["NASA", "JPL", "Hermes", "\\bAres\\b", "Pathfinder", "Sojourner", "Watney", "Lewis", "Martinez", "Johanssen", "\\bBeck\\b", "Vogel", "Kapoor", "Purnell", "Montrose", "\\bIris\\b", "\\bMAV\\b", "\\bHAB\\b", "Martian", "Bring him home", "receiving me", "Elrond"]) assert.doesNotMatch(src, new RegExp(n, "i"), n);
});
test("no request to another place", () => { for (const f of ["index.html", "style.css", "app.js", "ground.js", "field.js", "ship.js", "draw.js", "core.js"]) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, f), "utf8"), /https?:\/\/|fetch\(|XMLHttp/, f); });
console.log(`${count} tests passed`);
