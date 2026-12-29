"use strict";
/* node avatar-ops-holotable/test.js: the link and the search without a browser, the ground, and the protected names. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const G = require("./ground.js"), CORE = require("./core.js");
let count = 0; const test = (name, f) => { f(); count++; console.log("ok   " + name); };
const wait = (g, t) => { for (let i = 0; i < t * 20; i++) g.step(.05); };
const scanned = (seed = 1) => { const g = CORE.create(seed); assert.ok(g.lid()); wait(g, 1.7); assert.ok(g.scan()); wait(g, 6.1); assert.equal(g.S.phase, "areas"); return g; };
const opened = (seed) => { const g = scanned(seed); for (let i = 0; i < 5; i++) assert.ok(g.touch(g.wanted())); assert.equal(g.S.phase, "tune"); return g; };
const linked = (seed) => { const g = opened(seed); g.tune(g.S.goal.rate, g.S.goal.lag); wait(g, 2.1); assert.equal(g.S.phase, "there"); return g; };
const resting = (seed, walk = 12) => { const g = linked(seed); wait(g, CORE.WAKE + walk); assert.ok(g.lie()); wait(g, CORE.LIE + .1); return g; };
const searching = (seed, walk) => { const g = resting(seed, walk); assert.ok(g.off()); wait(g, 4.2); assert.equal(g.S.phase, "back"); wait(g, 1.7); assert.ok(g.up()); return g; };
const listened = (g) => { for (const i of [0, 1]) { assert.ok(g.pass(i)); wait(g, 4.1); } return g; };
const words = new Set(), hear = (g) => g.task().forEach((w) => words.add(w));

test("the scan starts only with the lid closed, and only once", () => { const g = CORE.create(1); assert.equal(g.scan(), false); g.lid(); assert.equal(g.lid(), false); wait(g, 1.7); assert.equal(g.S.phase, "scan"); wait(g, 20); assert.equal(g.S.ring, 0); g.scan(); assert.equal(g.scan(), false); wait(g, 3); assert.ok(g.S.ring > .4 && g.S.ring < .6); });
test("a wrong area is named, raises the pulse and opens nothing", () => { const g = scanned(), before = g.S.pulse, wrong = (g.wanted() + 1) % 5; assert.equal(g.touch(wrong), false); assert.ok(g.S.pulse > before); assert.match(g.task()[1], new RegExp(CORE.AREAS[wrong].name.toLowerCase())); assert.ok(g.S.lit.every((x) => !x)); });
test("an open area stays open when it is touched again", () => { const g = scanned(), w = g.wanted(); g.touch(w); assert.equal(g.touch(w), false); assert.equal(g.S.lit[w], true); assert.equal(g.S.misses, 0); });
test("the rhythms must match and hold: passing over the point is not enough", () => { const g = opened(); g.tune(g.S.goal.rate, g.S.goal.lag); wait(g, 1); g.tune(90, 50); wait(g, .1); assert.equal(g.S.held, 0); assert.equal(g.S.phase, "tune"); g.tune(500, -500); assert.deepEqual([g.S.rate, g.S.lag], [90, -50]); });
test("breaking off while the other body is on its feet is the hard way", () => { const g = linked(); assert.equal(g.lie(), false, "she cannot lie down before she is awake"); wait(g, 7); assert.ok(g.off()); assert.equal(g.S.safe, false); assert.ok(g.S.pulse > 150); assert.equal(g.S.phase, "back"); assert.match(g.task()[1], /on its feet/); });
test("breaking off before she lies still is not safe either", () => { const g = linked(); wait(g, 8); g.lie(); wait(g, 1); g.off(); assert.equal(g.S.safe, false); });
test("lying down first is the safe way: the areas close one by one", () => { const g = resting(); assert.ok(g.off()); assert.equal(g.S.safe, true); const seen = []; for (let i = 0; i < 90 && g.S.phase === "leaving"; i++) { seen.push(g.S.lit.filter(Boolean).length); g.step(.05); } assert.deepEqual([...new Set(seen)], [5, 4, 3, 2, 1]); assert.ok(g.S.lit.every((x) => !x)); });
test("a link left alone thins and breaks by itself; steadying keeps it", () => { const a = linked(), b = linked(); for (let t = 0; t < 150; t += 10) { wait(a, 10); wait(b, 10); b.steady(); } assert.equal(a.S.safe, false); assert.equal(b.S.phase, "there"); assert.equal(b.S.way, G.WALK.length - 1); });
test("the body stays where she left it", () => { const near = searching(1, 1).S.body, far = searching(1, 30).S.body; assert.ok(Math.hypot(near.u - far.u, near.v - far.v) > .2); });
test("wherever she stops, the four crossings are on land and hers is the only one with that height", () => {
  for (let way = 0; way <= G.WALK.length - 1; way += .1) { const g = CORE.create(1); Object.assign(g.S, { phase: "there", sync: 1, way }); g.off(); const { spots, body } = g.S; assert.equal(spots.length, 4); assert.ok(spots.every((p) => G.land(p.u, p.v))); const mine = spots.filter((p) => Math.hypot(p.u - body.u, p.v - body.v) < CORE.LIMIT); assert.equal(mine.length, 1); assert.ok(spots.every((p) => p === mine[0] || Math.abs(p.h - body.h) >= 5), `way ${way.toFixed(1)}: ${spots.map((p) => p.h)}`); }
});
test("the flag counts only after both passes; a wrong crossing says why", () => {
  const g = searching(); g.point(g.S.body.u, g.S.body.v); assert.equal(g.plant(), false); assert.equal(g.S.tries, 0); g.pass(0); assert.equal(g.pass(1), false, "one pass at a time"); wait(g, 4.1); assert.equal(g.pass(0), false); g.pass(1); wait(g, 4.1);
  const other = g.S.spots.find((p) => Math.hypot(p.u - g.S.body.u, p.v - g.S.body.v) > CORE.LIMIT); g.point(other.u, other.v); assert.equal(g.plant(), false); assert.match(g.task()[1], new RegExp(`${other.h} m; hers was ${g.S.body.h} m`)); g.point(g.S.body.u, g.S.body.v); assert.ok(g.plant()); assert.equal(g.S.phase, "found");
});
test("the flag never leaves the isle", () => { const g = searching(); for (let i = 0; i < 200; i++) g.nudge(.03, 0); assert.ok(G.land(g.S.flag.u, g.S.flag.v)); assert.equal(g.point(-1, 0), false); assert.equal(g.point(0, 0), false); });
test("the whole way ends with one kept entry, on the safe way and on the hard one", () => {
  for (const safe of [true, false]) for (let seed = 1; seed < 12; seed++) { let g; if (safe) g = searching(seed, seed * 3); else { g = linked(seed); wait(g, 5 + seed * 3); g.off(); wait(g, 1.7); g.up(); } assert.equal(g.save(), false); listened(g); g.point(g.S.body.u, g.S.body.v); assert.ok(g.plant()); assert.ok(g.save()); assert.equal(g.save(), false); hear(g); }
});
test("every phase says what to do", () => { const g = CORE.create(4); for (const p of ["open", "closing", "scan", "areas", "tune", "there", "lie", "leaving"]) { g.S.phase = p; const t = g.task(); assert.ok(t[0].length > 3 && t[1].length > 10 && !/undefined|NaN/.test(t.join()), p); hear(g); } });
test("table: the picture fills, stays inside, and a stripe changes it", () => {
  const w = 320, h = 180, a = new Uint8ClampedArray(w * h * 4), b = new Uint8ClampedArray(w * h * 4); for (const yaw of [0, 1, 2.5, 4]) { G.table(a, w, h, G.camera(yaw, .2, w, h)); let n = 0; for (let i = 3; i < a.length; i += 4) n += a[i] > 0; assert.ok(n > w * h * .08, `yaw ${yaw}`); }
  G.table(a, w, h, G.camera(0, .5, w, h)); G.table(b, w, h, G.camera(0, .5, w, h), [{ axis: "u", on: false, at: 1, echo: [.5], rgb: [255, 0, 0] }]); assert.ok(a.some((x, i) => x !== b[i]));
});
test("a point of the table goes nearer the visitor when v grows, and turns with the isle", () => { const c = G.camera(0, .4, 1280, 716), p = c.to(.5, .2, 0), q = c.to(.5, .8, 0); assert.ok(q[1] > p[1] && q[2] < p[2]); const t = G.camera(Math.PI, .4, 1280, 716).to(.5, .2, 0); assert.ok(Math.abs(t[1] - q[1]) < 1); });
test("her eyes: every pixel is painted, and the marks ahead are in the picture", () => { const px = new Uint8ClampedArray(160 * 90 * 4), m = G.eyes(px, 160, 90, { ...G.WALK[0], heading: 1, low: false }); for (let i = 3; i < px.length; i += 4) assert.equal(px[i], 255); assert.equal(m.length, G.MARKS.length); assert.ok(m.filter((x) => x.seen).every((x) => x.x >= 0 && x.x <= 160)); });
const FILES = ["index.html", "style.css", "app.js", "core.js", "ground.js", "glass.js", "pod.js", "table.js"], read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
test("no protected name in the interface", () => { const src = (FILES.map(read).join("\n").replace(/(\.\.\/)?docs\/avatar-ops-holotable\.\w+/g, "") + [...words].join(" ")); for (const n of ["avatar", "pandora", "na'?vi\\b", "\\bRDA\\b", "hell'?s gate", "unobtanium", "omaticaya", "eywa", "\\bAMP\\b", "samson", "valkyrie", "link unit", "psionic", "sully", "augustine", "quaritch", "selfridge", "spellman", "geo survey", "neural map", "main cam", "past entries", "air traffic", "link ops"]) assert.doesNotMatch(src, new RegExp(n, "i"), n); });
test("no request to another place", () => { for (const f of FILES) assert.doesNotMatch(read(f), /https?:\/\/|fetch\(|XMLHttp|@import/, f); assert.doesNotMatch(read("fonts.css").replace(/\/\*[\s\S]*?\*\//, ""), /https?:\/\//); });
console.log(`${count} tests passed`);
