"use strict";
/* node halo-mjolnir-hud/test.js — the rules alone, and the page against a small
   DOM stub. Measured values come from the frames listed in the sheet. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html");

/* scene: also draw the picture, to check its numbers. Slow, so only where p.bad is read. */
function boot({ calm = false, width = 1200, scene = false } = {}) {
  const els = new Map(), onWindow = {}, bad = [], said = [], timers = [];
  const context = () => new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : o[k] = /^create/.test(String(k)) ? (...a) => { a.forEach((v) => Number.isFinite(v) || bad.push(k)); return { addColorStop() {} }; }
      : (...a) => a.forEach((v) => typeof v !== "number" || Number.isFinite(v) || bad.push(String(k)))),
    set: (o, k, v) => { if (typeof v === "number" && !Number.isFinite(v)) bad.push(String(k)); o[k] = v; return true; },
  });
  class El {
    constructor(id) { Object.assign(this, { id, attrs: {}, on: {}, style: {}, innerHTML: "", text: "", hidden: false, width: 0, height: 0 }); const set = new Set(); this.classList = { add: (c) => set.add(c), remove: (c) => set.delete(c), toggle: (c, v) => (v ? set.add(c) : set.delete(c)) }; }
    get textContent() { return this.text; } set textContent(v) { this.text = v; if (this.id === "status") said.push(v); }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    addEventListener(t, f) { (this.on[t] ||= []).push(f); }
    getContext() { return (this.ctx ||= context()); }
    getBoundingClientRect() { return { left: 0, top: 0, width, height: width * 9 / 16 }; }
    fire(t, e = {}) { for (const f of this.on[t] || []) f({ preventDefault() {}, button: 0, pointerId: 1, detail: 1, ...e }); }
  }
  const $ = (id) => { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); };
  const buttons = (attr) => [...html.matchAll(new RegExp(`${attr}="(\\w+)"`, "g"))].map(([, v]) => { const b = $(`${attr}:${v}`); b.attrs[attr] = v; return b; });
  const document = { getElementById: $, querySelectorAll: (q) => [...new Set(buttons(q.slice(1, -1)))] };
  const heard = [];
  class Audio { constructor() { heard.push("context"); this.currentTime = 0; } createOscillator() { const p = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }; return { frequency: p, connect() {}, start: () => heard.push("tone"), stop() {} }; } createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } }
  const window = { devicePixelRatio: 1, AudioContext: Audio, matchMedia: () => ({ matches: calm }), addEventListener: (t, f) => (onWindow[t] ||= []).push(f), requestAnimationFrame: () => 1 };
  const sandbox = vm.createContext({ window, document, console, setTimeout: (f) => timers.push(f) });
  for (const f of ["suit.js", "scene.js", "app.js"]) vm.runInContext(read(f), sandbox, { filename: f });
  const R = window.REBROT;
  if (!scene) window.SCENE.works = window.SCENE.room = () => {};
  const p = {
    $, R, S: R.S, U: window.SUIT, V: window.SCENE, bad, said, heard, timers,
    down: (key, more) => { let stopped = false; onWindow.keydown.forEach((f) => f({ key, preventDefault() { stopped = true; }, target: { closest: () => null }, ...more })); return stopped; },
    up: (key) => onWindow.keyup.forEach((f) => f({ key })),
    tap: (key) => { p.down(key); p.up(key); },
    blur: () => onWindow.blur.forEach((f) => f({})),
    run: (s, dt = .02) => { for (let i = 0; i < Math.round(s / dt); i++) R.tick(dt); },
    quiet: () => { for (const o of R.S.world.strays) { o.next = 1e9; o.t = 1e9; o.goal = null; } for (const o of R.S.world.wardens) { o.t = 1e9; o.goal = null; } },
    count: (id) => ($(id).getAttribute("d") || "").split("M").length - 1,
    fill: () => 1 - (parseFloat($("cutShape").getAttribute("d").slice(1)) + 14 - 1640) / 209,
  };
  return p;
}
let count = 0;
function test(name, fn) { fn(); count++; console.log("ok  " + name); }
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} is not near ${b}`);

test("holding fire empties the drawn magazine round by round, 12.5 a second", () => {
  const p = boot(); p.quiet();
  assert.deepEqual([p.count("left"), p.count("spent")], [60, 0]);
  p.down(" "); const seen = [];
  for (let i = 0; i < 100; i++) { p.R.tick(.02); if (seen.at(-1) !== p.count("left")) seen.push(p.count("left")); }
  assert.deepEqual(seen, Array.from({ length: seen.length }, (_, i) => 59 - i), "one at a time");
  near(60 - seen.at(-1), 25, 1, "rounds in two seconds"); assert.equal(p.count("left") + p.count("spent"), 60);
  p.up(" "); const n = p.count("left"); p.run(.5); assert.equal(p.count("left"), n);
});
test("rounds go from the end of the lowest row", () => {
  const p = boot(); p.quiet(); const y = (d) => d.split("M").slice(1).map((s) => +s.split(" ")[1].split("L")[0]);
  p.S.suit.tools[0].mag = 26; p.R.display();
  assert.deepEqual([...new Set(y(p.$("left").getAttribute("d")))], [85, 102]); assert.deepEqual([...new Set(y(p.$("spent").getAttribute("d")))], [102, 119]);
});
test("at ten left the spent rounds warn and the refill is offered", () => {
  const p = boot(); p.quiet(); p.S.suit.tools[0].mag = 11; p.R.display(); assert.equal(p.$("ammo").getAttribute("class"), ""); assert.equal(p.$("prompt").textContent, "");
  p.S.suit.tools[0].mag = 10; p.R.display(); assert.equal(p.$("ammo").getAttribute("class"), "low"); assert.equal(p.$("prompt").textContent, "Refill: R");
});
test("refill: 2.8 s, then rounds and reserve change together; not twice, not when full", () => {
  const p = boot(); p.quiet(); p.S.suit.tools[0].mag = 20; p.tap("r"); p.tap("r"); p.run(2.7); assert.deepEqual([p.S.suit.tools[0].mag, p.S.suit.tools[0].spare], [20, 240]);
  p.run(.2); assert.deepEqual([p.S.suit.tools[0].mag, p.S.suit.tools[0].spare], [60, 200]); p.tap("r"); assert.equal(p.S.suit.refill, 0);
  p.S.suit.tools[0] = { mag: 0, spare: 7 }; p.tap("r"); p.run(3); assert.deepEqual({ ...p.S.suit.tools[0] }, { mag: 7, spare: 0 }); assert.equal(p.$("plate1").getAttribute("fill"), "var(--none)", "empty reserve turns red");
});
test("an empty tool refills by itself; with nothing left it stays silent", () => {
  const p = boot(); p.quiet(); p.S.suit.tools[0] = { mag: 2, spare: 60 }; p.down(" "); p.run(.4); assert.ok(p.S.suit.refill > 0); p.run(2.7); assert.ok(p.S.suit.tools[0].mag > 50); p.up(" ");
  p.S.suit.tools[0] = { mag: 1, spare: 0 }; p.said.length = 0; p.down(" "); p.run(1); assert.equal(p.said.filter((t) => /Nothing left/.test(t)).length, 1); assert.match(p.$("prompt").textContent, /Change tool/);
});
test("changing tool draws twelve pins in one row", () => {
  const p = boot(); p.quiet(); p.tap("q"); assert.equal(p.count("left"), 12); p.down("f"); p.run(1); p.up("f"); near(p.count("left"), 9, 1, "three a second");
});
test("a jar flies, bursts, and folds the strays near it; at none the plate is red", () => {
  const p = boot(); p.quiet(); const o = p.S.world.strays[0]; Object.assign(o, { x: 0, z: 13 });
  p.tap("g"); assert.equal(p.S.suit.jars, 3); p.run(2.2); assert.ok(o.fallen > 0); assert.ok(!p.S.world.strays[1].fallen);
  p.tap("g"); p.tap("g"); p.tap("g"); assert.equal(p.S.suit.jars, 0); assert.equal(p.$("plate2").getAttribute("fill"), "var(--none)"); p.tap("g"); assert.equal(p.S.suit.jars, 0);
});
test("the shield falls from the left, warns when gone, waits 4.5 s and fills in 4", () => {
  const p = boot(); p.quiet(); near(p.fill(), 1, .01, "full"); p.tap("h"); near(p.S.suit.shield, .66, .001, "one hit"); near(p.fill(), .66, .01, "drawn"); assert.equal(p.$("vitals").getAttribute("class"), "");
  p.tap("h"); p.tap("h"); assert.equal(p.S.suit.shield, 0); assert.equal(p.S.suit.health, 8, "health is safe while there is shield"); assert.equal(p.$("vitals").getAttribute("class"), "warn");
  p.run(4.4); assert.equal(p.S.suit.shield, 0); p.run(2.1); near(p.S.suit.shield, .5, .03, "half way"); assert.equal(p.$("vitals").getAttribute("class"), "warn");
  p.run(2.1); assert.equal(p.S.suit.shield, 1); assert.equal(p.$("vitals").getAttribute("class"), "");
});
test("a hit while it grows starts the wait again", () => {
  const p = boot(); p.quiet(); for (let i = 0; i < 3; i++) p.tap("h"); p.run(6); const s = p.S.suit.shield; assert.ok(s > .3); p.tap("h"); const t = p.S.suit.shield; assert.ok(t < s); p.run(4); assert.equal(p.S.suit.shield, t);
});
test("without shield the lamps go, change colour and do not come back; at none the suit restarts", () => {
  const p = boot(); p.quiet(); for (let i = 0; i < 6; i++) p.tap("h"); assert.equal(p.S.suit.health, 5); assert.equal(p.$("lamps").getAttribute("fill"), "var(--lamp-yellow)"); assert.equal(p.count("lamps"), 5);
  p.run(10); assert.equal(p.S.suit.health, 5); assert.equal(p.S.suit.shield, 1);
  for (let i = 0; i < 6; i++) p.tap("h"); assert.equal(p.$("lamps").getAttribute("fill"), "var(--lamp-red)"); p.tap("h"); p.tap("h"); assert.ok(p.S.down > 0); p.tap("h"); p.down("w"); p.run(3); p.up("w"); assert.equal(p.S.down, 0); assert.equal(p.S.suit.health, 8);
  assert.deepEqual([1, 2, 3, 5, 6, 8].map(p.U.healthTone), ["red", "red", "yellow", "yellow", "blue", "blue"]);
});
test("a double charge stacks red and green and is lost in that order", () => {
  const p = boot(); p.quiet(); p.S.suit.shield = 3; p.R.display(); assert.equal(p.$("over").getAttribute("fill"), "var(--green)"); assert.equal(p.$("under").getAttribute("fill"), "var(--red)");
  for (let i = 0; i < 4; i++) p.tap("h"); assert.equal(p.$("over").getAttribute("fill"), "var(--red)"); p.run(9); near(p.S.suit.shield, 1.64, .001, "extra layers do not grow back");
});
test("the tracker shows who moves within 15 m, where they are, and forgets in 1.4 s", () => {
  const p = boot(); p.quiet(); const blips = () => [...p.$("blips").innerHTML.matchAll(/cx="([\d.-]+)" cy="([\d.-]+)" r="10" fill="url\(#(\w+)/g)].map(([, x, y, t]) => [+x, +y, t]);
  p.run(2); assert.deepEqual(blips(), [], "nobody moves");
  const o = p.S.world.strays[0]; Object.assign(o, { x: 7.5, z: 0, t: 9, goal: { x: 7.5, z: 60 } }); p.S.idle = 99; p.run(.22);
  let [x, y, t] = blips()[0]; near(x, 194, 1, "7.5 m to the right is half way"); near(y, 948.5, 4, "level"); assert.equal(t, "foe");
  p.S.me.yaw = Math.PI / 2; p.run(.02); [x, y] = blips()[0]; near(x, 154, 4, "after a right turn it is ahead"); near(y, 908.5, 1, "ahead is up");
  o.goal = null; o.t = 1e9; o.x = 7.5; p.run(1.5); assert.deepEqual(blips(), [], "it stands still");
  Object.assign(o, { x: 16, z: 0, t: 9, goal: { x: 40, z: 0 } }); p.run(1); assert.deepEqual(blips(), [], "too far");
  p.down("w"); p.run(.3); p.up("w"); assert.deepEqual(blips().at(-1).slice(2), ["ally"], "your own steps show in the middle");
});
test("walking and turning by key and by button; focus loss lets go", () => {
  const p = boot(); p.quiet(); p.down("w"); p.run(1); p.up("w"); near(p.S.me.z, 4.2, .1, "a second of walking"); p.down("ArrowRight"); p.run(.5); p.up("ArrowRight"); near(p.S.me.yaw, .9, .03, "half a second of turning");
  const b = p.$("data-hold:back"); b.fire("pointerdown"); p.run(.5); b.fire("pointerup"); const z = p.S.me.z; assert.ok(z < 4.2); p.run(.5); assert.equal(p.S.me.z, z);
  b.fire("click", { detail: 0 }); assert.ok(p.R.held.has("back"), "Enter on the button is a short press"); p.timers.pop()(); assert.ok(!p.R.held.has("back"));
  p.down("w"); p.blur(); assert.equal(p.R.held.size, 0); assert.equal(p.down("r", { ctrlKey: true }), false, "Ctrl+R still reloads"); assert.equal(p.down(" ", { target: { closest: () => ({}) } }), false, "Space on a button is the button's");
});
test("dragging turns; a tap turns to the point and fires a short burst", () => {
  const p = boot(); p.quiet(); const s = p.$("stage"); s.fire("pointerdown", { clientX: 600, clientY: 300 }); s.fire("pointermove", { clientX: 400, clientY: 300 }); s.fire("pointerup", { clientX: 400, clientY: 300 }); assert.ok(p.S.me.yaw > .2); p.run(1); assert.equal(p.S.suit.tools[0].mag, 60);
  const o = p.S.world.strays[0]; Object.assign(o, { x: 6, z: 12 }); p.S.me.yaw = 0; const f = .62 * 1200, x = 600 + f * .5;
  s.fire("pointerdown", { clientX: x, clientY: 330 }); s.fire("pointerup", { clientX: x, clientY: 330 }); p.run(1.5); near(p.S.me.yaw, Math.atan(.5), .01, "faces the point"); near(p.S.suit.tools[0].mag, 54, 2, "a burst"); assert.ok(o.life < 12);
});
test("strays wait for the visitor, then their sparks can empty the shield", () => {
  const p = boot({ scene: true }); p.run(15, .05); assert.equal(p.S.suit.shield, 1); assert.equal(p.S.world.bolts.length, 0);
  let low = 1; for (let i = 0; i < 60; i++) { p.tap("ArrowLeft"); p.run(1, .05); low = Math.min(low, p.S.suit.shield); } assert.ok(low < 1, "hit at least once in a minute of standing still"); assert.deepEqual(p.bad, []);
});
test("crates give and stay when nothing is missing", () => {
  const p = boot(); p.quiet(); const at = (k) => { const c = p.S.world.crates.find((o) => o.kind === k); Object.assign(p.S.me, { x: c.x, z: c.z }); p.run(.04); return c; };
  assert.ok(!at("mend").gone); p.S.suit.health = 2; assert.ok(at("mend").gone); assert.equal(p.S.suit.health, 8); at("rivets"); assert.equal(p.S.suit.tools[0].spare, 360); assert.ok(!at("jars").gone); at("charge"); assert.equal(p.S.suit.shield, 3); assert.match(p.$("notes").innerHTML, /Double charge/);
});
test("waking: health lamp by lamp at the measured times, from the right", () => {
  const p = boot(); p.tap("F2"); assert.equal(p.$("health").style.display, "none"); assert.equal(p.$("bar").style.display, "none"); p.run(3); const log = [];
  for (let i = 0; i < 260; i++) { p.R.tick(.02); const n = p.count("lamps"); if (log.at(-1)?.[1] !== n) log.push([+(p.S.wake.t).toFixed(1), n, p.$("lamps").getAttribute("fill").slice(11, -1)]); }
  assert.deepEqual(log.map((l) => l[1]), [1, 2, 3, 4, 5, 6, 7, 8]); assert.deepEqual(log.map((l) => l[2]), ["red", "red", "yellow", "yellow", "yellow", "", "", ""]); [0, 1.5, 2, 2.5, 3, 3.5, 4, 4.5].forEach((t, i) => near(log[i][0], t, .11, "lamp " + (i + 1)));
  p.S.wake.t = 0; p.R.display(); assert.match(p.$("lamps").getAttribute("d"), /^M1758/, "the first lamp is the last place");
});
test("waking: look, walk, shield, wait, spark, and the shield back; then tool and tracker outside", () => {
  const p = boot({ scene: true }); p.tap("F2"); p.run(9.1); assert.equal(p.S.wake.stage, "look"); p.down("w"); p.run(1); p.up("w"); assert.equal(p.S.me.z, 0, "no walking yet");
  for (const k of ["ArrowLeft", "ArrowRight"]) { const n = p.S.wake.look; p.down(k); for (let i = 0; i < 100 && p.S.wake.look === n; i++) p.R.tick(.02); p.up(k); assert.equal(p.S.wake.look, n + 1); }
  p.S.me.yaw = 0; p.tap("y"); p.down("ArrowUp"); p.run(.3); p.up("ArrowUp"); assert.ok(p.S.me.pitch < 0, "reversed"); p.tap("y"); p.S.me.pitch = 0;
  for (const k of ["ArrowUp", "ArrowDown"]) { p.down(k); p.run(k === "ArrowUp" ? .4 : .7); p.up(k); } assert.equal(p.S.wake.stage, "walk"); assert.equal(p.$("bar").style.display, "none");
  p.S.me.pitch = 0; p.down("w"); p.run(1.7); p.up("w"); assert.equal(p.S.wake.stage, "shield"); assert.equal(p.$("bar").style.display, ""); assert.equal(p.$("vitals").getAttribute("class"), "warn");
  p.run(4); assert.equal(p.S.wake.stage, "ready"); p.run(5); assert.equal(p.S.wake.stage, "ready", "it waits"); p.tap("Enter"); p.run(1.1); assert.equal(p.S.wake.shield, 0, "all at once"); p.run(4.2); assert.equal(p.S.wake.shield, 0); p.run(4.4); assert.equal(p.S.wake.stage, "done"); assert.equal(p.$("vitals").getAttribute("class"), "");
  for (const id of ["ammo", "tracker"]) assert.equal(p.$(id).style.display, "none");
  p.tap("Enter"); assert.equal(p.S.view, "field"); assert.equal(p.$("ammo").style.display, "none"); p.tap("g"); assert.equal(p.S.suit.jars, 4, "no jar without the tool");
  p.down("w"); p.run(1.2); p.up("w"); assert.equal(p.$("ammo").style.display, ""); assert.equal(p.$("tracker").style.display, "none"); p.run(3.2); assert.equal(p.$("tracker").style.display, ""); assert.deepEqual(p.bad, []);
});
test("waking: an arrow and the status line say where the lit lamp is when it is out of the picture", () => {
  for (const width of [1200, 360]) {
    const p = boot({ width }); p.tap("F2"); p.run(9.1); const way = p.$("way").style, status = () => p.$("status").textContent;
    assert.equal(p.S.wake.stage, "look"); assert.equal(way.display, "none", "the first lamp is in the picture"); assert.doesNotMatch(status(), /out of the picture/);
    p.S.wake.look = 1; Object.assign(p.S.me, { yaw: 0, pitch: .6 }); p.run(.02);      /* the ceiling */
    assert.equal(way.display, ""); assert.match(status(), /out of the picture: down and to the right\.$/);
    assert.ok(parseFloat(way.left) > 55 && parseFloat(way.top) > 85, "lower edge, right half"); const turn = parseFloat(way.rotate); assert.ok(turn > 0 && turn < 90, "points down and right");
    p.down("ArrowRight"); p.run(.42); p.up("ArrowRight"); assert.equal(p.S.wake.look, 1, "right alone does not reach it"); assert.match(status(), /: down\.$/); near(parseFloat(way.rotate), 90, 8, "now straight down");
    p.down("ArrowDown"); p.run(.4); assert.equal(way.display, "none", "in the picture again"); assert.doesNotMatch(status(), /out of the picture/); p.run(.3); p.up("ArrowDown"); assert.equal(p.S.wake.look, 2, "and found");
    for (const [look, yaw, pitch, words, x, y] of [[0, 2, 0, "to the left", 6, 50], [1, -2, 0, "to the right", 94, 50], [2, .37, -.6, "up and to the left", null, 16], [3, .37, .6, "down and to the left", null, 92], [0, -.37 + Math.PI - .01, -.6, "up and to the left", 6, null]]) {
      p.S.wake.look = look; Object.assign(p.S.me, { yaw, pitch }); p.run(.02); assert.ok(status().endsWith(`: ${words}.`), status()); if (x) near(parseFloat(way.left), x, .1, words); if (y) near(parseFloat(way.top), y, .5, words);
    }
    p.tap("F1"); p.run(.02); assert.equal(way.display, "none", "never outside");
  }
});
test("Enter does nothing before its time; F1 and X start over with the whole display", () => {
  const p = boot(); p.tap("F2"); p.run(1); p.tap("Enter"); assert.equal(p.S.wake.stage, "dark"); p.tap("x"); assert.equal(p.S.wake.t, 0); p.tap("F1"); assert.equal(p.$("ammo").style.display, ""); assert.equal(p.$("tracker").style.display, ""); assert.equal(p.$("deck-wake").hidden, true);
});
test("sound is off until asked, and stops when asked", () => {
  const p = boot(); p.quiet(); p.down(" "); p.run(.5); assert.deepEqual(p.heard, []); p.$("data-do:sound").fire("click"); p.run(.5); const n = p.heard.length; assert.ok(n > 3); p.tap("m"); p.run(.5); assert.equal(p.heard.length, n);
});
test("reduced motion: the ring of the tracker and the wind stand still", () => {
  const p = boot({ calm: true }); p.quiet(); const seen = new Set(); for (let i = 0; i < 50; i++) { p.R.tick(.05); seen.add(p.$("wave1").getAttribute("r")); } assert.deepEqual([...seen], ["56"]); assert.equal(p.S.world.wind, 0);
  const css = read("style.css"), calm = css.slice(css.indexOf("prefers-reduced-motion")); for (const name of [".warn .edge", ".low .spent", ".low .tint", ".low #left"]) assert.ok(calm.includes(name + " { animation: none"), name);
});
test("hits in a row flash at most twice a second", () => {
  const p = boot(); p.quiet(); const f = p.$("flash"), set = f.setAttribute.bind(f); let n = 0; f.setAttribute = (k, v) => { if (v) n++; set(k, v); };
  for (let i = 0; i < 6; i++) { p.tap("h"); p.run(.1); } assert.equal(n, 2);
});
test("no name of the game in the interface, and no outside address", () => {
  const all = html + ["suit.js", "scene.js", "app.js", "style.css"].map(read).join("\n");
  assert.ok(!/\bhalo\b|master chief|mjolnir|cortana|unsc|covenant|spartan|warthog|checkpoint|bungie|xbox/i.test(all.replace(/halo-mjolnir-hud/g, ""))); assert.ok(!/https?:|@import|url\((?!#)/.test(all));
});
console.log(`halo-mjolnir-hud: ${count} tests passed`);
