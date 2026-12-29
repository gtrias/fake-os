"use strict";
/* Test for duskers-terminal. The rules (ship.js) are played directly; the page
   (app.js) runs on a small DOM stub, same approach as wopr/test.js: no jsdom,
   the page has no build step. Covers the first wreck from the airlock to the
   report, the syntax of the orders, doors, power, what lives there, bites and
   the damaged picture, the airlocks to space, four hundred wrecks from a seed,
   the keyboard and the pointer, stars, drones, reduced motion, sound off by
   default, and that no protected name reaches the interface.
   Run: node duskers-terminal/test.js */

const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const HTML = read("index.html"), CODE = ["ship.js", "view.js", "app.js"];
const { WRECK } = (() => { const window = {}; vm.runInNewContext(read("ship.js"), { window, console }); return window; })();

/* ---- the rules ---- */
function play(ship = WRECK.firstShip(), aliases = {}) {
  const lines = [], heard = [], M = WRECK.board(ship, WRECK.crew(), { say: (k, a, b = "") => lines.push([k, `${a} ${b}`.trim()]), fx: (n) => heard.push(n), aliases });
  const p = { M, lines, heard, go: (line, t = 0) => { const from = lines.length; M.order(line); M.step(t); return lines.slice(from).map(([k, a]) => `${k}: ${a}`).join("\n"); }, d: (n) => M.drones[n - 1] };
  return p;
}
const powered = () => { const p = play(); p.go("a1; navigate 2 r2; generator", 6); return p; };

{ /* following the hints alone finishes the first wreck, and nobody is hurt */
  const p = play(); let turns = 0;
  while (!p.M.over && turns++ < 80) { const [, line] = p.M.hint(); p.go(line, line ? .1 : .5); for (let i = 0; i < 40 && p.M.drones.some((d) => d.tasks.length); i++) p.M.step(.5); }
  assert.ok(p.M.over?.enough, "three fuel"); assert.strictEqual(p.M.over.lost.length, 0); assert.ok(p.M.drones.every((d) => d.hp === d.max)); assert.ok(p.M.over.fuel >= 3);
  assert.ok(p.M.lodgers.length === 1 && p.M.lodgers[0].room === "r6", "it stays shut in r6");
}
{ /* syntax: chains, codes alone, active drone, drone as a target, home, all, errors */
  const p = powered(), { M } = p;
  assert.ok(M.on.has(0) && M.get("a1").open); assert.match(p.go("d1 d2"), /^$/); assert.ok(M.get("d1").open && M.get("d2").open);
  p.go("D1"); assert.ok(!M.get("d1").open, "capitals too"); p.go("open d1; close d2"); assert.ok(M.get("d1").open && !M.get("d2").open);
  assert.match(p.go("navigate r3", 5), /Petrel to r3/); assert.strictEqual(p.d(1).room, "r3", "without a number, the active drone");
  p.go("navigate 3 1", 6); assert.strictEqual(p.d(3).room, "r3", "drone 3 goes to drone 1"); p.go("navigate all 1", 6); assert.ok(p.M.drones.every((d) => d.room === "r3"), "everybody goes to drone 1"); p.go("navigate all home", 9); p.go("navigate 1 3 r3", 6); p.go("navigate 2 r2; generator 2", 6); p.go("navigate 1 3 home", 7); assert.ok([1, 3].every((n) => p.d(n).room === "r1"));
  assert.match(p.go("navigate 1 r5"), /cannot reach r5: d3 is closed/); assert.match(p.go("dd1"), /^bad: No such order: dd1\nsay: help/); assert.match(p.go("d40"), /^bad: There is no d40/); assert.match(p.go("navigate 7 r2"), /no drone 7/); assert.match(p.go("navigate"), /Where to/);
  assert.match(p.go("open r3"), /Open: .*d2/s); assert.ok(M.get("d3").open, "all the doors of a room"); p.go("close all"); assert.ok(M.ship.doors.every((d) => d.air || !d.open)); assert.ok(M.get("a1").open, "close all leaves the airlocks");
  assert.match(p.go("constructor"), /No such order/); assert.strictEqual(p.go(" ; ; "), ""); assert.match(p.go("help"), /key: navigate/); assert.match(p.go("help motion"), /key: motion/);
  assert.match(p.go("flag r5"), /^$/); assert.ok(M.flags.has("r5")); p.go("flag clear"); assert.strictEqual(M.flags.size, 0); assert.match(p.go("info d9"), /no power/); assert.match(p.go("info r9"), /nobody has been there/);
}
{ /* aliases, also inside one another, and completion */
  const aliases = {}, p = play(undefined, aliases); p.go("alias in=a1; navigate 2 r2"); assert.strictEqual(aliases.in, "a1; navigate 2 r2", "the whole line"); p.go("in", 5); assert.strictEqual(p.d(2).room, "r2");
  p.go("alias loop=loop"); assert.match(p.go("loop"), /calls itself/); assert.match(p.go("alias open=a1"), /is taken/); p.go("alias in="); assert.match(p.go("in"), /No such order/);
  assert.strictEqual(p.M.complete("nav"), "igate"); assert.strictEqual(p.M.complete("d1; ga"), "ther"); assert.strictEqual(p.M.complete("close a"), "ll"); assert.strictEqual(p.M.complete("navigate"), ""); assert.strictEqual(p.M.complete(""), "");
}
{ /* power: dead doors, the socket, and what happens when Heron leaves it */
  const p = play(); p.go("a1; navigate 1 r2", 5); assert.match(p.go("d1"), /d1 is dead/); assert.match(p.go("generator"), /Heron: generator|r1 has no socket/); p.go("navigate 2 r2; generator 2", 6); p.go("d1"); assert.ok(p.M.get("d1").open);
  assert.match(p.go("navigate 2 r1"), /the power is off/); assert.match(p.go("d1"), /dead/); assert.ok(p.M.get("d1").open, "it stays as it was");
  assert.match(p.go("navigate 1 r3; close a1", .05), /Petrel to r3/);
  const q = powered(); q.go("d2; d1; navigate 1 r4", 6); q.go("d8; navigate 1 r9", 7); assert.match(q.go("d9"), /dead/, "the wing has its own socket"); q.go("navigate 2 r9; generator 2", 14); q.go("d9"); assert.ok(q.M.get("d9").open);
}
{ /* a door closes ahead; a door with somebody in it does not close */
  const p = powered(); p.go("d1"); p.go("navigate 1 r3", 1); assert.match(p.go("d1", 6), /Petrel stops: d1 is closed/); assert.notStrictEqual(p.d(1).room, "r3");
  const q = powered(); q.go("d1; navigate 1 r3"); while (Math.abs(q.d(1).y - 30) > .3) q.M.step(.05); assert.match(q.go("d1"), /will not close: Petrel/);
}
{ /* listening, the lure, and the way of what lives there */
  const p = powered(); p.go("d1; navigate 3 4 r3", 5); assert.match(p.go("motion"), /r5: something moves/); assert.match(p.go("motion 3"), /already/); assert.strictEqual(p.d(3).slots[0].left, 11);
  p.go("", 30); assert.strictEqual(p.M.lodgers[0].room, "r5", "a closed door holds"); assert.match(p.go("navigate 3 r2", 1), /^say/); assert.strictEqual(p.d(3).listen, null, "moving ends it");
  p.go("navigate 3 r3", 5); p.go("d3; lure 4", 3); p.go("navigate 3 4 r2", 7); assert.strictEqual(p.M.lodgers[0].room, "r3", "it comes to the noise"); p.go("d1"); assert.ok(!p.M.get("d1").open);
}
{ /* bites, the picture, degauss, and a drone that stops */
  const p = powered(); p.go("d1; navigate 1 r3; gather 1", 8); p.go("d3; navigate 1 r5"); while (p.d(1).hp === 100) p.M.step(.05);
  assert.strictEqual(p.d(1).hp, 86); assert.ok(p.d(1).q < 1); p.go("degauss 1"); assert.strictEqual(p.d(1).q, 1);
  const load = p.d(1).load.scrap; assert.ok(load >= 2); p.M.step(20); assert.notStrictEqual(p.d(1).dead, null); assert.ok(p.M.get(p.d(1).room).items.length >= load, "what it carried stays there");
  assert.match(p.go("navigate 1 r1"), /does not answer/); assert.notStrictEqual(p.M.active, 1, "the next drone takes over");
  p.go("navigate all r1", 9); assert.match(p.go("exit"), /a1 is open/); p.go("a1; exit"); assert.deepStrictEqual([...p.M.over.lost], [1]); assert.ok(!p.M.over.enough);
}
{ /* leaving somebody behind asks twice */
  const p = play(); p.go("a1; navigate 4 r2", 5); assert.match(p.go("exit"), /Knot still over there/); assert.ok(!p.M.over); p.go("time"); assert.match(p.go("exit"), /still over there/); p.go("exit"); assert.deepStrictEqual([...p.M.over.lost], [4]);
}
{ /* an airlock to space: asks twice, empties the room, and never ours */
  const p = powered(); p.go("d1; navigate 3 r3", 5); p.go("d4"); while (p.M.lodgers[0].room !== "r6") p.M.step(.1); p.go("d4"); assert.ok(!p.M.get("d4").open, "free to close as soon as it is inside");
  assert.match(p.go("a2"), /again/); assert.ok(!p.M.get("a2").open); assert.match(p.go("a2", 4), /open to space/); assert.strictEqual(p.M.lodgers.length, 0); assert.strictEqual(p.M.get("r6").items.length, 0);
  p.go("d3"); assert.match(p.go("d4"), /our own hold/); assert.ok(!p.M.get("d4").open);
}
{ /* by hand: walls stop it, an open door does not, whatever the step */
  const p = powered(); p.M.active = 1; p.go("navigate 1 r2", 5); for (let i = 0; i < 400; i++) p.M.drive(0, -1, .05); assert.strictEqual(p.d(1).room, "r2"); p.go("d1");
  while (Math.abs(p.d(1).x - 19) > .2) p.M.drive(Math.sign(19 - p.d(1).x), 0, .02); for (let i = 0; i < 80; i++) p.M.drive(0, -1, .05); assert.strictEqual(p.d(1).room, "r3"); assert.ok(p.M.seen.has("r3"));
}
{ /* wrecks from a seed: the same again, nothing overlaps, and the fuel can be reached */
  assert.strictEqual(JSON.stringify(WRECK.anyShip(12, 4)), JSON.stringify(WRECK.anyShip(12, 4)));
  for (let seed = 1; seed <= 400; seed++) {
    const ship = WRECK.anyShip(seed, 2 + seed % 6), at = `seed ${seed}`, boxes = [...ship.rooms, ...ship.doors.map((d) => ({ ...d, w: 2, h: 2 }))];
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => assert.ok(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${at}: ${a.id} over ${b.id}`)));
    const sockets = new Map(ship.rooms.filter((r) => r.socket).map((r) => [r.id, r.grid])), grid = new Map(ship.rooms.map((r) => [r.id, r.grid]));
    /* open what each socket in reach can open, until nothing changes */
    const seen = new Set(["r1", "r2"]); for (let more = true; more;) { more = false; const live = new Set([...sockets].filter(([id]) => seen.has(id)).map(([, g]) => g)); for (const d of ship.doors) if (d.b && seen.has(d.a) !== seen.has(d.b) && (d.open || live.has(grid.get(d.a)) || live.has(grid.get(d.b)))) { seen.add(d.a); seen.add(d.b); more = true; } }
    const safe = ship.rooms.filter((r) => seen.has(r.id) && !ship.lodgers.includes(r.id)).flatMap((r) => r.items).filter((i) => i.kind === "fuel").length;
    assert.ok(safe >= ship.need, `${at}: ${safe} fuel`); assert.ok(!ship.lodgers.includes("r2") && ship.doors.every((d) => !d.open || (!d.air && !ship.lodgers.includes(d.a) && !ship.lodgers.includes(d.b))), `${at}: shut in`);
  }
  /* later doors give way */
  const p = play(WRECK.anyShip(3, 2)), l = p.M.lodgers[0], d = p.M.doorsOf(l.room).find((q) => q.b), side = p.M.get(p.M.beyond(d, l.room)); Object.assign(p.d(1), { room: side.id, x: side.x + 1, y: side.y + 1 }); p.M.step(26); assert.ok(p.lines.some(([, t]) => t.includes("working on"))); p.M.step(27); assert.ok(d.stuck || p.M.ship.doors.some((q) => q.stuck));
}

/* ---- the page ---- */
function open({ width = 1600, height = 945, reduced = false, coarse = false } = {}) {
  const ids = new Map(), listeners = {}; let audio = 0, frame;
  class El {
    constructor(tag) { Object.assign(this, { tagName: tag, nodeType: 1, attrs: {}, on: {}, kids: [], parent: null, own: "", hidden: false, disabled: false, value: "", selectionStart: 0, scrollTop: 0, scrollLeft: 0, scrollHeight: 100, clientHeight: 100, scrollWidth: 100, clientWidth: 100 });
      this.style = { setProperty(k, v) { this[k] = v; } }; const set = () => new Set((this.attrs.class || "").split(" ").filter(Boolean)), keep = (x) => { this.attrs.class = [...x].join(" "); };
      this.classList = { add: (c) => keep(set().add(c)), remove: (c) => { const x = set(); x.delete(c); keep(x); }, contains: (c) => set().has(c), toggle: (c, on = !set().has(c)) => { const x = set(); if (on) x.add(c); else x.delete(c); keep(x); } }; }
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === "disabled") this.disabled = true; } getAttribute(k) { return this.attrs[k] ?? null; } toggleAttribute(k, on) { if (on) this.attrs[k] = ""; else delete this.attrs[k]; }
    addEventListener(t, f) { (this.on[t] ??= []).push(f); } fire(t, more = {}) { if (t === "click" && this.disabled) return; for (const f of this.on[t] || []) f({ target: this, preventDefault() {}, ...more }); }
    get children() { return this.kids; } get firstChild() { return this.kids[0]; } get textContent() { return this.own + this.kids.map((k) => k.textContent).join(""); } set textContent(v) { this.kids = []; this.own = String(v); }
    append(...kids) { for (const k of kids) { k.remove?.(); k.parent = this; this.kids.push(k); } } replaceChildren(...kids) { this.kids = []; this.append(...kids); } remove() { if (this.parent) this.parent.kids = this.parent.kids.filter((k) => k !== this); this.parent = null; }
    contains(n) { return n === this || this.kids.some((k) => k.contains?.(n)); } focus() { document.activeElement = this; } blur() { document.activeElement = document.body; } setSelectionRange(a) { this.selectionStart = a; }
    getBoundingClientRect() { return { left: 0, top: 0, width, height: height - 45 }; } getContext() { return pen; }
  }
  const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (t[k] = k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {})), set: (t, k, v) => { t[k] = v; return true; } });
  const document = { body: new El("BODY"), createElement: (t) => new El(t.toUpperCase()), createElementNS: (_, t) => new El(t), createTextNode: (t) => ({ textContent: t }), getElementById: (id) => { if (!ids.has(id)) { assert.ok(HTML.includes(`id="${id}"`), "no element with id " + id); ids.set(id, new El("DIV")); if (id === "docking") ids.get(id).append(new El("B"), new El("I")); } return ids.get(id); } };
  document.activeElement = document.body;
  const window = { innerWidth: width, innerHeight: height, devicePixelRatio: 1, addEventListener(t, f) { (listeners[t] ??= []).push(f); }, requestAnimationFrame(f) { frame = f; }, matchMedia: (q) => ({ matches: q.includes("motion") ? reduced : q.includes("pointer") ? coarse : width <= 1100 }), AudioContext: class { constructor() { audio++; this.currentTime = 0; } createOscillator() { return { frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } } };
  window.window = window; const context = vm.createContext({ window, document, console, setTimeout: () => {}, Path2D: class {} });
  for (const f of CODE) vm.runInContext(read(f), context, { filename: f });
  const $ = document.getElementById, A = window.GRAPNEL;
  const key = (k, more = {}) => { let stopped = false; const e = { key: k, target: document.activeElement, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, preventDefault() { stopped = true; }, ...more }; listeners.keydown.forEach((f) => f(e)); const on = document.activeElement;
    if (stopped) return; if (on === $("line")) { if (k.length === 1) { on.value += k; on.selectionStart = on.value.length; on.fire("input"); } else if (k === "Enter") $("entry").fire("submit"); } else if (k === "Enter" || k === " ") on.fire("click"); };
  const all = (el, out = []) => { if (el.nodeType === 1) { out.push(el); el.kids.forEach((k) => all(k, out)); } return out; };
  const button = (root, label) => { const b = all($(root)).find((e) => (e.tagName === "BUTTON" || e.attrs.role === "button") && (e.attrs["aria-label"] || e.textContent).startsWith(label)); assert.ok(b, `no button ${label} in ${root}`); return b; };
  return { A, $, key, all, button, window, document, audio: () => audio, type: (line) => { for (const c of line) key(c); key("Enter"); }, run: (t) => { for (; t > 0; t -= .05) A.step(.05); if (A.M) A.draw(); }, frame: (n) => frame(n), log: () => $("lines").textContent, up: (k) => listeners.keyup.forEach((f) => f({ key: k })) };
}

{ /* start-up: one line a second, any key shows all, Y docks for two seconds */
  const p = open(); p.run(.4); assert.strictEqual(p.$("page").children.length, 1); p.run(1); assert.strictEqual(p.$("page").children.length, 2); p.key("x"); assert.match(p.$("page").textContent, /Y\/N/);
  p.key("y"); assert.ok(!p.$("docking").hidden); p.run(1.9); assert.strictEqual(p.A.G.screen, "text"); p.run(.2); assert.strictEqual(p.A.G.screen, "wreck"); assert.strictEqual(p.document.activeElement, p.$("line")); assert.strictEqual(p.audio(), 0, "silent at the start");
}
{ /* keyboard: typing, ghost, Tab, history, Space, numbers, signs, F8 */
  const p = open({ reduced: true }); p.A.wreck(); p.type("a1"); assert.match(p.log(), /> a1/); assert.ok(p.A.M.get("a1").open); p.key("n"); assert.strictEqual(p.$("ghost").textContent, "avigate"); p.key("Tab"); assert.strictEqual(p.$("line").value, "navigate ");
  p.type("2 r2"); p.run(5); assert.strictEqual(p.A.M.drones[1].room, "r2"); p.key("ArrowUp"); assert.strictEqual(p.$("line").value, "navigate 2 r2"); p.key("Escape"); assert.strictEqual(p.$("line").value, "");
  p.key("3"); assert.strictEqual(p.A.M.active, 3); assert.strictEqual(p.$("line").value, ""); p.key(" "); assert.ok(p.A.G.eye && !p.$("eye").hidden); p.key("ArrowLeft"); assert.ok(p.A.G.held.size); const x = p.A.M.drones[2].x; p.run(.3); p.up("ArrowLeft"); assert.ok(p.A.M.drones[2].x < x); p.run(.2); p.key(" "); assert.ok(!p.A.G.eye);
  p.type("navigate 1 r2"); assert.match(p.log(), /Petrel to r2/); p.key("'"); assert.ok(p.$("plan").classList.contains("no-signs")); p.key("F8"); assert.ok(p.$("console").classList.contains("max")); p.type("nonsense"); assert.match(p.log(), /No such order: nonsense/); p.type("clear"); assert.strictEqual(p.log(), "");
  p.$("sound").fire("click"); assert.strictEqual(p.audio(), 1);
}
{ /* the first wreck with the pointer alone, on a phone; every order has its key */
  const p = open({ width: 360, height: 740, coarse: true }), plan = (id) => p.button("plan", id + ","), card = (n, i = 0) => p.$("cards").children[n - 1].children[i], keyOf = (w) => p.button("keys", w), rest = () => { for (let i = 0; i < 60 && p.A.M.drones.some((d) => d.tasks.length); i++) p.run(.5); };
  p.A.hurry(); p.button("page", "[Y]").fire("click"); p.run(2.1); const { M } = p.A;
  plan("a1").fire("click"); card(2).fire("click"); plan("r2").fire("click"); rest(); card(2, 1).fire("click"); rest(); assert.ok(M.on.has(0)); plan("d1").fire("click"); card(1).fire("click"); plan("r3").fire("click"); card(3).fire("click"); plan("r3").fire("click"); rest(); card(3, 1).fire("click"); assert.match(p.$("alarm").textContent, /r5/);
  plan("d4").fire("click"); for (let i = 0; i < 100 && M.lodgers[0].room !== "r6"; i++) p.run(.5); plan("d4").fire("click"); assert.ok(!M.get("d4").open); assert.ok(p.$("alarm").hidden);
  keyOf("open").fire("click"); for (const d of ["d2", "d3", "d5", "d7"]) plan(d).fire("click"); assert.strictEqual(p.$("line").value, "open d2 d3 d5 d7 "); keyOf("Enter").fire("click"); assert.ok(["d2", "d3", "d5", "d7"].every((d) => M.get(d).open));
  card(1).fire("click"); for (const r of ["r4", "r7", "r8"]) { plan(r).fire("click"); rest(); card(1, 1).fire("click"); rest(); } assert.strictEqual(M.drones[0].load.fuel, 3);
  keyOf("navigate").fire("click"); keyOf("all").fire("click"); plan("r1").fire("click"); keyOf("Enter").fire("click"); rest(); plan("a1").fire("click"); keyOf("exit").fire("click"); p.run(1.2); assert.strictEqual(p.A.G.screen, "text"); p.A.hurry(); assert.match(p.$("page").textContent, /Fuel \.+ 3 of 3\[PASS\]/); assert.strictEqual(p.A.G.fuel, 4); assert.ok(p.A.G.sky.wrecks[0].done);
  const words = [...p.$("keys").children, ...[1, 2, 3, 4].flatMap((n) => p.$("cards").children[n - 1].children)].map((b) => b.textContent.toLowerCase()).join(" "); for (const order of Object.keys(WRECK.ORDERS)) assert.ok(words.includes(order), `${order} cannot be pressed`);
}
{ /* stars and drones: three tabs, travel costs fuel, swap, mend, board; the picture breaks */
  const p = open(), { A } = p, { G } = A; A.show("stars"); for (const [k, name] of [["1", "Universe"], ["2", "Galaxy"], ["3", "System"]]) { p.key(k); assert.strictEqual(p.button("stars", `[${k}] ${name}`).attrs["aria-pressed"], "true"); }
  G.fuel = 9; G.sel = 1; A.drawStars(); const price = +/Fuel to go(\d+)/.exec(p.$("stars").textContent)[1]; p.key("t"); assert.strictEqual(G.fuel, 9 - price); assert.strictEqual(G.screen, "crew");
  p.key("2"); p.key("b"); assert.strictEqual(G.crew[0].slots[1].id, "plate"); p.key("Enter"); assert.strictEqual(G.crew[0].slots[1], null); assert.ok(G.stock.some((u) => u.id === "plate")); G.crew[0].hp = 50; p.key("m"); assert.strictEqual(G.crew[0].hp, 60); assert.strictEqual(G.scrap, 3);
  p.key(" "); p.run(2.2); assert.strictEqual(G.screen, "wreck"); assert.ok(!A.M.ship.first); A.show("stars"); assert.ok(p.button("stars", "The drones are out").disabled, "no travel with drones out"); A.show("wreck");
  A.toggleEye(); const d = A.M.drones[0]; d.q = .2; d.hitAt = A.M.t; p.run(.1); assert.ok(p.$("console").classList.contains("shaken")); d.dead = A.M.t; p.run(.5); p.run(2);
  const { cardLight } = p.window.SIGHT; assert.strictEqual(cardLight(0), 1); assert.ok(cardLight(1) < .1 && cardLight(1.16) > .9 && cardLight(3) === 0, "1.10, 0.77 and 0.60 s");
  /* an empty tank never ends the game: the nearest wreck is always in reach */
  const q = open().A; q.G.fuel = 0; q.show("stars"); assert.strictEqual(q.G.sky.wrecks.filter((_, i) => { q.G.sel = i; q.drawStars(); return i && q.G.act; }).length, 1);
}
{ /* measures of the lossless frame, 1600 × 900 */
  const css = read("style.css"); for (const n of ["1072.4", "604.3", "514.6", "284.6", "1177.5", "1393.5", "218"]) assert.ok(css.includes(`calc(${n} * var(--u))`), n); assert.match(css, /prefers-reduced-motion/);
  for (const c of ["#01ff31", "#46cbfe", "#e8d800", "#7874ec", "#f89848", "#2c5883", "#53a3cb"]) assert.ok(css.includes(c), c);
}
{ /* nothing of the game in the interface; nothing from other hosts */
  const text = [HTML, ...CODE.map(read), read("style.css")].join("\n").replaceAll("duskers-terminal", "");
  for (const name of ["Duskers", "Misfits", "Keenan", "Justice Ryder", "Tyrant", "Stratos", "Caenaculum", "Gibraltar", "Doble", "AutoTrade", "[JIL", "Matt", "Sarah", "Holly", "Twiki", "Kellee", "Wally", "Jeremy", "Brendan", "Aaron", "Cori", "White Rabbit", "Superkarcher", "VectorBattle", "Unrecognized", "inconclusive", "infestation", "derelict", "Cargo Class", "SIGNAL LOST", "REACQUIRE", "Mission Started", "salvage operation"]) assert.ok(!text.toLowerCase().includes(name.toLowerCase()), `“${name}” is in the page`);
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(text), "no other hosts");
}
console.log("duskers-terminal: all passed");
