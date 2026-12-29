"use strict";
/* node half-life-hev/test.js — the rules alone, a pilot that plays the whole walk with
   the same input a visitor gives, and the page against a small DOM stub. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");

function rules() {
  const window = {}, box = vm.createContext({ window, console });
  for (const f of ["map.js", "rules.js"]) vm.runInContext(read(f), box, { filename: f });
  window.RULES.reset(); return { R: window.RULES, W: window.WORKS, get G() { return window.RULES.G; } };
}
/* The pilot turns to a point and walks. It only gives input; it never writes the state. */
function pilot(p) {
  const { R } = p, dt = 1 / 60;
  const turn = (x, z) => { const me = p.G.me; let d = Math.atan2(x - me.x, -(z - me.z)) - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return d; };
  const api = {
    wait: (s, input = {}) => { for (let i = 0; i < s / dt; i++) R.step(dt, input); },
    until: (test, s = 20, input = {}) => { for (let i = 0; i < s / dt; i++) { if (test()) return; R.step(dt, input); } assert.fail("never: " + test + " at " + JSON.stringify(p.G.me)); },
    go: (x, z, { jump = false, tol = .15, s = 25 } = {}) => {
      let leap = jump; if (jump) api.until(() => p.G.me.ground, 2);
      for (let i = 0; i < s / dt; i++) { const me = p.G.me; if (Math.hypot(x - me.x, z - me.z) < tol) return; R.step(dt, { turn: turn(x, z), ahead: 1, jump: leap }); leap = false; if (p.G.phase === "dead") return; }
      assert.fail(`cannot reach ${x}, ${z}: ${JSON.stringify(p.G.me)}`);
    },
    look: (m) => { const e = R.eye(); R.step(dt, { turn: turn(m.x, m.z), tilt: Math.atan2(m.y - e.y, Math.hypot(m.x - e.x, m.z - e.z)) - p.G.me.pitch }); },
    fire: () => { api.until(() => !p.G.wait && !p.G.reload); R.step(dt, { fire: true }); },
    arm: (n, id) => { do R.choose(n); while (p.G.menu.id !== id); R.fire(); assert.equal(p.G.hand, id); },
  };
  return api;
}
/* The whole walk, in parts, so that a test can stop at one. */
const PARTS = {
  ride: (p, a) => { a.wait(23.2); assert.equal(p.G.phase, "walk"); assert.ok(Math.abs(p.G.me.y) < .01); },
  suit: (p, a) => { a.go(0, 8); a.go(5, 8); a.go(9, 8.6); a.go(10.1, 6.6, { tol: .3 }); a.until(() => p.G.suit, 3, { ahead: 1 }); },
  cell: (p, a) => { a.go(10.1, 7.4); a.go(7.4, 9.3, { tol: .5 }); },
  planks: (p, a) => { a.go(11, 8); a.go(15.6, 8); assert.equal(p.G.hand, "bar"); a.go(18.4, 8); a.look({ x: 19.1, y: 1.3, z: 8 }); for (let i = 0; i < 3; i++) a.fire(); assert.equal(p.G.planks, 3); },
  heat: (p, a) => {
    a.go(22.2, 7.3); a.go(24.6, 10.9); assert.equal(p.G.hand, "foam"); a.go(26, 8);
    for (const [i, x] of [[0, 26], [1, 30], [2, 33.6]]) { a.go(x, 8); a.look(p.W.jets[i]); for (let n = 0; n < 3; n++) a.fire(); assert.equal(p.R.jetOn(i), false, "leak " + i); }
    a.go(38, 8); a.go(43, 8);
  },
  water: (p, a) => { a.go(43, 4.6); a.arm(4, "rods"); a.go(43.4, 7); a.look({ x: 47, y: 0, z: 6 }); a.fire(); a.until(() => p.G.earth > 0, 3); a.go(44.3, 4.6); a.go(52, 4.6); a.go(54.5, 4.6); a.go(54.8, 10.6); a.look(p.W.breaker); a.wait(.1, { use: true }); assert.ok(p.G.power); },
  gas: (p, a) => { a.go(55, 12.4); a.go(55, 14.5); a.go(54.65, 17); a.go(54.7, 19.9); a.go(55.8, 21.9, { jump: true }); a.go(55.7, 24.7); a.go(54.4, 26.8, { jump: true }); a.go(54.4, 29.1); a.go(55.5, 31.2, { jump: true }); a.go(55.5, 34); a.go(55, 38); },
  bridge: (p, a) => { a.go(51.9, 38.9); assert.equal(p.G.hand, "driver"); a.go(55, 39.6); for (const l of p.W.latches) { a.look(l); a.fire(); } a.until(() => p.G.bridge === 1, 12); a.go(55, 52); a.go(55, 57); },
  stair: (p, a) => { a.go(55, 57.3); a.go(53, 58.6); a.go(57, 60.5); a.go(55, 62.8); a.until(() => p.G.me.ground); a.go(55, 66); },
  hoist: (p, a) => { a.go(55, 72.5); a.go(56, 73.8); a.look(p.W.lever); a.wait(.1, { use: true }); assert.equal(p.G.phase, "leave"); a.until(() => p.G.phase === "done", 12); },
};
const play = (p, last) => { const a = pilot(p); for (const [name, part] of Object.entries(PARTS)) { part(p, a); if (name === last) break; } return a; };

let count = 0;
function test(name, fn) { fn(); count++; console.log("ok  " + name); }

const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} is not near ${b}`);

test("the walk can be finished with the input of a visitor, without a scratch", () => {
  const p = rules(), G = p.G; play(p);
  assert.equal(G.tally.tries, 0); assert.equal(G.tally.hurt, 0); assert.equal(G.tally.falls, 0); assert.ok(G.tally.time < 240, "time " + G.tally.time);
});
test("without the suit there is no lamp, no menu and no way out of the suit room", () => {
  const p = rules(); play(p, "ride"); const a = pilot(p); p.R.torch(); p.R.choose(0); assert.equal(p.G.torch.on, false); assert.equal(p.G.menu, null);
  a.go(0, 8); a.go(9, 8.6); a.go(12, 8); a.wait(3, { ahead: 1 }); assert.ok(p.G.me.x < 13.4, "the door is shut"); assert.equal(p.G.taken.aid1, undefined);
});
test("the first cell takes the suit from 0 to 15, and the voice says it", () => {
  const p = rules(), a = play(p, "suit"); assert.equal(p.G.energy, 0); PARTS.cell(p, a); assert.equal(p.G.energy, 15);
  const heard = new Set(); for (let i = 0; i < 1200; i++) { p.R.step(1 / 60); if (p.G.said) heard.add(p.G.said.text); } assert.ok(heard.has("Cells at 15 percent.")); assert.ok(heard.has(p.R.SAY.hello[0]) && heard.has(p.R.SAY.hello2[0]));
});
test("a number that changes goes from 228 to 100 in five seconds; the ammunition from 200", () => {
  const p = rules(), a = play(p, "suit"); a.wait(6); assert.equal(p.R.lit(p.G.healthFade), 100); p.R.damage(8, "heat"); assert.equal(p.R.lit(p.G.healthFade), 228);
  a.wait(2.5); near(p.R.lit(p.G.healthFade), 164, 2, "half way"); a.wait(2.6); assert.equal(p.R.lit(p.G.healthFade), 100);
  p.G.tools.foam = { clip: 10, spare: 20 }; p.R.take("foam"); a.wait(.5); p.R.fire(); assert.equal(p.G.ammoFade, 200); a.wait(5.1); near(p.G.ammoFade, 98, 1, "ammunition at rest");
});
test("energy takes four fifths of a blow at half price; a fall goes straight to the health", () => {
  const p = rules(); play(p, "suit"); p.G.energy = 50; p.R.damage(20, "heat"); assert.deepEqual([p.G.health, p.G.energy], [96, 42]);
  p.G.energy = 4; p.R.damage(20, "heat"); assert.deepEqual([p.G.health, p.G.energy], [84, 0]); p.G.energy = 50; p.R.damage(20, "fall"); assert.deepEqual([p.G.health, p.G.energy], [64, 50]);
});
test("a fall hurts above 580 units a second and kills at 1024", () => {
  for (const [high, want] of [[5, 0], [7, 21], [10, 49]]) {
    const p = rules(), a = play(p, "suit"); p.G.voice.last = {}; Object.assign(p.G.me, { x: 55, y: -8 + high, z: 73, vy: 0, ground: false }); a.until(() => p.G.me.ground, 4); near(100 - p.G.health, want, 2, `from ${high} m`); assert.equal(p.G.tally.falls, want ? 1 : 0);
  }
  const p = rules(), a = play(p, "suit"); Object.assign(p.G.me, { x: 55, y: 0, z: 45, ground: false }); a.until(() => p.G.phase === "dead", 5); assert.equal(p.R.again(), true); assert.equal(p.G.phase, "walk"); assert.ok(p.G.me.x > 6 && p.G.health >= 60, "back in the suit room");
});
test("the side of a blow lights up for at most 0.3 s; very near, all four", () => {
  const p = rules(), a = play(p, "suit"), me = p.G.me; Object.assign(me, { x: 8, z: 8, y: 0, yaw: 0 });
  const from = (x, z) => { p.G.pain = { front: 0, right: 0, rear: 0, left: 0 }; p.R.damage(4, "heat", { x: me.x + x, y: 1.6, z: me.z + z }); return Object.keys(p.G.pain).filter((k) => p.G.pain[k] > .4).join(); };
  assert.equal(from(0, -5), "front"); assert.equal(from(5, 0), "right"); assert.equal(from(0, 5), "rear"); assert.equal(from(-5, 0), "left"); assert.equal(from(4, -4), "front,right"); assert.equal(from(.5, 0), "front,right,rear,left");
  from(0, -5); a.wait(.2); assert.ok(p.G.pain.front > .4); a.wait(.15); assert.equal(p.G.pain.front, 0);
});
test("what hurts stays two seconds at least and leaves in the dark of its blink", () => {
  const p = rules(), a = play(p, "suit"); p.R.damage(4, "heat"); p.R.damage(4, "gas"); assert.deepEqual(p.G.tiles.map((o) => o.kind).join(), "gas,heat", "the new one below"); a.wait(1.9); assert.equal(p.G.tiles.length, 2); a.until(() => !p.G.tiles.length, 1.7); assert.ok(p.R.blink() * 256 < 45);
});
test("the voice: 0.1 s for the first, 3.5 s between two, four in the queue, no repeating", () => {
  const p = rules(), a = play(p, "suit"); a.wait(30); const G = p.G; G.said = null; const heard = [], t0 = G.t; p.R.say("sprain"); p.R.say("bone"); p.R.say("sprain");
  for (let i = 0; i < 700; i++) { p.R.step(1 / 60); if (G.said && heard.at(-1)?.t !== G.said.t) heard.push({ t: G.said.t, text: G.said.text }); }
  assert.deepEqual(heard.map((h) => h.text), [p.R.SAY.sprain[0], p.R.SAY.bone[0]]); near(heard[0].t - t0, .1, .03, "first"); near(heard[1].t - heard[0].t, 3.5, .03, "gap");
  a.wait(30); G.said = null; for (const id of ["dropping", "critical", "near", "aid", "air"]) p.R.say(id); assert.equal(G.voice.queue.filter(Boolean).length, 4); assert.ok(!G.voice.queue.includes("dropping"), "the fifth takes the place of the first");
});
test("the columns: a key opens, the same key goes down, fire takes, Esc leaves", () => {
  const p = rules(), a = play(p, "suit"), G = p.G; G.tools = { bar: {}, foam: { clip: 10, spare: 20 }, driver: { clip: 8, spare: 16 } }; G.hand = "bar";
  p.R.choose(2); assert.deepEqual({ ...G.menu }, { column: 2, id: "foam" }); a.wait(20); assert.ok(G.menu, "it never closes by itself"); p.R.choose(2); assert.equal(G.menu.id, "driver"); p.R.choose(2); assert.equal(G.menu.id, "foam");
  p.R.cancel(); assert.deepEqual([G.menu, G.hand], [null, "bar"]); p.R.choose(2); p.R.fire(); assert.deepEqual([G.menu, G.hand, G.tools.foam.clip], [null, "foam", 10], "taking a tool does not use it"); p.R.choose(1); assert.equal(G.menu.id, null); p.R.fire(); assert.equal(G.hand, "foam");
});
test("magazine, reserve and refill", () => {
  const p = rules(), a = play(p, "suit"), G = p.G; G.tools.foam = { clip: 1, spare: 3 }; p.R.take("foam"); a.fire(); assert.equal(G.tools.foam.clip, 0); a.until(() => !G.wait); p.R.fire(); assert.ok(G.reload > 0, "an empty one refills"); a.wait(1.6); assert.deepEqual({ ...G.tools.foam }, { clip: 3, spare: 0 }); assert.equal(p.R.reload(), false);
});
test("live water hurts, a rod makes it safe for twelve seconds, the mains for good", () => {
  const p = rules(), a = play(p, "heat"); Object.assign(p.G.me, { x: 48, y: -1.2, z: 5 }); a.wait(.6); assert.ok(p.G.health < 100); const h = p.G.health; p.G.earth = 12; a.wait(11.5); assert.equal(p.G.health, h); a.wait(1.2); assert.ok(p.G.health < h, "live again");
});
test("the crates cross the water without a rod", () => {
  const p = rules(), a = play(p, "heat"); p.G.hand = "bar"; a.go(43.7, 9.2); a.go(45.8, 9.6, { jump: true, tol: .3 }); a.go(46.4, 9.4); a.go(48.6, 9, { jump: true, tol: .3 }); a.go(49.2, 9.1); a.go(51.4, 9.6, { jump: true, tol: .3 }); a.go(52, 9.7); a.go(54.6, 9.9, { jump: true, tol: .3 }); assert.equal(p.G.health, 100); assert.ok(p.G.me.y > -.1);
});
test("steam and gas hurt where they are, and only there", () => {
  const p = rules(), a = play(p, "planks"); a.go(27.8, 8); a.wait(1); assert.equal(p.G.health, 100); a.go(29, 8); a.wait(.6); assert.ok(p.G.health < 100 && p.G.tiles[0].kind === "heat");
  const q = rules(), b = play(q, "water"); Object.assign(q.G.me, { x: 57, y: -3, z: 24 }); b.wait(1.1); assert.ok(q.G.health < 100 && q.G.tiles[0].kind === "gas"); const kept = q.G.health; Object.assign(q.G.me, { x: 55.8, y: 0, z: 23 }); b.wait(2); assert.equal(q.G.health, kept);
});
test("one can get out of the gas and of the water", () => {
  const p = rules(), a = play(p, "water"); for (const [x0, z0, x, z, x1, z1] of [[56, 22, 52.5, 19.9, 52.5, 15], [55.6, 27, 57.5, 29.2, 57.5, 34]]) { Object.assign(p.G.me, { x: x0, y: -3, z: z0 }); p.G.health = 100; a.go(x, z); a.go(x1, z1); assert.ok(p.G.me.y > -.1); }
  for (const [x, x1] of [[46, 43.4], [52, 54.6]]) { Object.assign(p.G.me, { x, y: -1.2, z: 4.6 }); a.go(x1, 4.6); assert.ok(p.G.me.y > -.1); }
});
test("spent ammunition comes back, so nobody is left without a way on", () => {
  const p = rules(), a = play(p, "gas"); a.go(51.9, 38.9); p.G.tools.driver = { clip: 0, spare: 0 }; a.go(53.5, 39.5); a.wait(11); a.go(52, 38.4, { tol: .4 }); a.wait(.2); assert.ok(p.G.tools.driver.spare > 0);
});
test("at every moment there is one line that says what to do", () => {
  const p = rules(), seen = new Set(), step = p.R.step; p.R.step = (...x) => { step(...x); seen.add(p.R.goal()); }; play(p); assert.ok(seen.size > 24, "only " + seen.size); for (const t of seen) assert.ok(t.length > 5 && t.length < 130, t);
});

/* ---- the page, on a small DOM */
function page({ calm = false, width = 1000, height = 700 } = {}) {
  const html = read("index.html"), els = new Map(), onWindow = {}, drawn = [], timers = [], frames = [], heard = [];
  const context = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : o[k] = /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : k === "measureText" ? (t) => ({ width: t.length * 7 }) : (...a) => { a.forEach((v) => typeof v !== "number" || Number.isFinite(v) || drawn.push(["bad", k])); drawn.push([k, o.fillStyle, o.strokeStyle, ...a]); }), set: (o, k, v) => { o[k] = v; return true; } });
  class El {
    constructor(id, attrs = {}) { const set = {}; Object.assign(this, { id, attrs, on: {}, hidden: false, textContent: "", style: { set background(v) { set.b = v; }, get background() { return set.b; } } }); }
    getAttribute(k) { return this.attrs[k] ?? null; } setAttribute(k, v) { this.attrs[k] = String(v); } addEventListener(t, f) { (this.on[t] ||= []).push(f); } getContext() { return (this.c ||= context()); }
    getBoundingClientRect() { return { left: 0, top: 0, width, height }; } fire(t, e = {}) { for (const f of this.on[t] || []) f({ button: 0, pointerId: 1, clientX: 0, clientY: 0, preventDefault() {}, ...e }); }
  }
  for (const [, tag] of html.matchAll(/<(\w+[^>]*)>/g)) { const attrs = Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])); if (attrs.id || attrs["data-do"] || attrs["data-hold"]) els.set(attrs.id || (attrs["data-do"] || "hold:" + attrs["data-hold"]), new El(attrs.id, attrs)); }
  const list = [...els.values()], document = { getElementById: (id) => { assert.ok(els.has(id), "no #" + id); return els.get(id); }, querySelectorAll: (q) => list.filter((e) => q.slice(1, -1) in e.attrs) };
  const param = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, node = (n) => () => ({ connect() {}, start() { heard.push(n); }, stop() {}, gain: param, frequency: param, Q: param });
  class AudioContext { constructor() { heard.push("context"); this.currentTime = 0; this.sampleRate = 100; } createOscillator = node("tone"); createGain = node(""); createBiquadFilter = node(""); createBufferSource = node("noise"); createBuffer() { return { getChannelData: () => new Float32Array(100) }; } suspend() { heard.push("suspend"); } resume() {} }
  const window = { AudioContext, matchMedia: () => ({ matches: calm, addEventListener() {} }), addEventListener: (t, f) => (onWindow[t] ||= []).push(f), setTimeout: (f) => timers.push(f), requestAnimationFrame: (f) => frames.push(f), performance: { now: () => 0 }, devicePixelRatio: 1 };
  const box = vm.createContext({ window, document, console, Path2D: class {} });
  for (const f of ["map.js", "rules.js"]) vm.runInContext(read(f), box, { filename: f });
  window.SCENE = { init: () => 1, resize() {}, render: () => ({ dark: 1, bright: 0 }), happen() {}, scale: 1, toward: () => ({ x: Math.sin(window.RULES.G.me.yaw), y: 0, z: -Math.cos(window.RULES.G.me.yaw) }) };
  for (const f of ["hud.js", "app.js"]) vm.runInContext(read(f), box, { filename: f });
  timers.forEach((f) => f()); const A = window.CARAPACE;
  const p = { html, $: (id) => els.get(id), A, get G() { return A.G; }, heard, R: window.RULES, down: (key, more) => { let stopped = false; onWindow.keydown.forEach((f) => f({ key, preventDefault() { stopped = true; }, target: { closest: () => null }, ...more })); return stopped; }, blur: () => onWindow.blur.forEach((f) => f({})), up: (key) => onWindow.keyup.forEach((f) => f({ key })), run: (s) => { for (let i = 0; i < s * 60; i++) A.tick(1 / 60); A.words(); }, look: () => { drawn.length = 0; A.show(0); assert.ok(!drawn.some((d) => d[0] === "bad"), "a number is not finite"); return drawn; } };
  p.tap = (key) => { p.down(key); p.up(key); }; p.touch = (x, y) => { p.$("hud").fire("pointerdown", { clientX: x, clientY: y }); p.$("hud").fire("pointerup", { clientX: x, clientY: y }); };
  p.suited = () => { p.tap("Enter"); p.run(.3); Object.assign(p.G.me, { x: 10.1, z: 6.2 }); p.run(.2); assert.ok(p.G.suit); return p; }; return p;
}
const used = (d) => new Set(d.flatMap((x) => [x[1], x[2]]));

test("page: no light of the display before the suit, all of it at once after", () => {
  const p = page(); p.tap("Enter"); p.run(.3); assert.equal(p.G.phase, "walk"); assert.equal(p.look().filter((d) => d[0] === "fill" || d[0] === "stroke").length, 0); Object.assign(p.G.me, { x: 10.1, z: 6.2 }); p.run(.05);
  const d = p.look(); assert.ok(d.filter((x) => x[0] === "stroke").length >= 6); assert.ok(used(d).has("rgb(100,63,0)"), "amber at 100 of 255");
});
test("page: red from 25 down, full red from 15 down; the lamp red under a fifth", () => {
  const p = page().suited(); p.run(6); p.G.health = 26; assert.ok(!used(p.look()).has("rgb(98,0,0)")); p.G.health = 25; assert.ok(used(p.look()).has("rgb(98,0,0)")); p.G.health = 15; assert.ok(used(p.look()).has("rgb(250,0,0)")); assert.ok(used(p.look()).has("rgb(255,160,0)"), "the thin bar stays amber"); p.G.health = 100; p.G.torch.charge = 19; assert.ok(used(p.look()).has("rgb(100,6,6)"));
});
test("page: walk, turn, jump, lamp and refill by keyboard; a lost window lets go of the keys", () => {
  const p = page().suited(), me = p.G.me; Object.assign(me, { x: 8, y: 0, z: 8, yaw: Math.PI / 2 }); assert.ok(p.down("w")); p.run(.5); assert.ok(me.x > 9); p.blur(); const x = me.x; p.run(.3); assert.equal(me.x, x);
  p.down("ArrowRight"); p.run(.3); p.up("ArrowRight"); assert.ok(me.yaw > Math.PI / 2 + .4); p.down(" "); p.run(.1); assert.ok(me.y > .3); p.up(" "); p.tap("f"); assert.ok(p.G.torch.on); assert.equal(p.down("w", { ctrlKey: true }), false);
});
test("page: numbers and a click take a tool; a tap on a cell, on a tool and on the lamp too", () => {
  const p = page().suited(), u = p.A.u; p.G.tools = { bar: {}, foam: { clip: 10, spare: 20 }, driver: { clip: 8, spare: 16 } }; p.tap("3"); p.tap("3"); assert.equal(p.G.menu.id, "driver"); p.A.words(); assert.equal(p.$("col3").getAttribute("aria-pressed"), "true"); p.look(); p.touch(500, 400); assert.equal(p.G.hand, "driver"); assert.equal(p.G.tools.driver.clip, 8);
  p.tap("1"); p.touch((10 + 170 + 5 + 25 + 8) * u, 20 * u); assert.equal(p.G.menu.column, 2); p.touch(100 * u, 50 * u); assert.equal(p.G.hand, "foam"); p.touch(1000 - 30 * u, 30 * u); assert.ok(p.G.torch.on); p.tap("1"); p.tap("Escape"); assert.equal(p.G.menu, null);
});
test("page: a drag looks around and does not use the tool", () => {
  const p = page().suited(); p.G.tools.foam = { clip: 10, spare: 0 }; p.R.take("foam"); p.run(.5); const yaw = p.G.me.yaw, h = p.$("hud"); h.fire("pointerdown", { clientX: 500, clientY: 300 }); for (let i = 1; i < 8; i++) h.fire("pointermove", { clientX: 500 - i * 20, clientY: 300 }); h.fire("pointerup", { clientX: 360, clientY: 300 }); p.run(.05);
  assert.ok(p.G.me.yaw > yaw + .3); assert.equal(p.G.tools.foam.clip, 10); p.touch(500, 300); p.run(.02); assert.equal(p.G.tools.foam.clip, 9);
});
test("page: sound is off until asked for, and can be turned off again", () => {
  const p = page().suited(); p.run(3); assert.equal(p.heard.length, 0); p.tap("m"); assert.equal(p.$("sound").getAttribute("aria-pressed"), "true"); p.tap("f"); p.run(.05); assert.ok(p.heard.includes("tone")); p.tap("m"); assert.equal(p.$("sound").getAttribute("aria-pressed"), "false"); assert.equal(p.heard.at(-1), "suspend"); const n = p.heard.length; p.tap("f"); p.run(1); assert.equal(p.heard.length, n);
});
test("page: with less motion the shaft stays dark and the words come whole", () => {
  const p = page({ calm: true }); p.run(6); const d = p.look(); assert.equal(p.$("veil").style.background, "rgba(0,0,0,1)"); assert.ok(d.filter((x) => x[0] === "fillText").length > 40, "the whole place name"); assert.ok(!used(d).has("rgb(240,134,44)"));
  const q = page(); q.run(5.8); const e = q.look().filter((x) => x[0] === "fillText"); assert.ok(e.length > 10 && e.length < 30, "letter by letter: " + e.length);
});
test("page: what the suit says is also in the page, and the last line leads to a new walk", () => {
  const p = page().suited(); p.run(1.5); assert.match(p.$("live").textContent, /^Suit: Shell closed/); p.R.damage(500, "heat"); p.run(1); assert.equal(p.$("next").hidden, false); assert.equal(p.$("next").textContent, "Try again"); p.tap("Enter"); p.run(.1); assert.equal(p.G.phase, "walk"); assert.equal(p.$("next").hidden, true);
  p.G.phase = "done"; p.G.tally.time = 100; p.run(.1); p.look(); p.$("next").fire("click"); assert.equal(p.G.phase, "ride");
});
test("page: a phone gets the same display, with nothing over something else", () => {
  const p = page({ width: 360, height: 384 }).suited(), u = p.A.u; assert.ok(u >= .72); assert.ok(360 / u > 128 + 40 + 60 + 8 * 20 + 24 + 20, "energy and ammunition fit side by side: " + 360 / u); p.G.tools.foam = { clip: 10, spare: 20 }; p.R.take("foam"); p.R.choose(2); p.look();
});
test("nothing of the game in the interface, and no address outside the site", () => {
  const text = ["index.html", "map.js", "rules.js", "scene.js", "hud.js", "app.js", "style.css"].map(read).join("\n").replaceAll("../docs/half-life-hev.html", "").replaceAll("docs/half-life-hev.md", "");
  for (const word of ["Half-Life", "Black Mesa", "Freeman", "HEV", "H.E.V", "lambda", "λ", "Valve ", "Sierra", "Xen", "Gordon", "Barney", "Mark IV", "crowbar", "Anomalous", "Aperture", "morphine", "fracture", "laceration", "very safe"]) assert.ok(!new RegExp(word.replace(/[.]/g, "\\."), word === "Xen" || word === "HEV" ? "" : "i").test(text), word);
  assert.ok(!/https?:\/\//.test(text)); assert.ok(!systems().includes("CARAPACE")); function systems() { return fs.readFileSync(path.join(__dirname, "..", "systems.jsonl"), "utf8").split("\n").filter((l) => l && !l.includes('"half-life-hev"')).map((l) => JSON.parse(l).homage); }
});
console.log(count + " tests");
