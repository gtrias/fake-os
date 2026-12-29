"use strict";
/* DOM-stub test for oblivion-tower-desk/app.js, same approach as wopr/test.js:
   no jsdom, the page has no build step. Covers what the visitor does on the
   three screens by keyboard and pointer, the times read on the published
   sequences, reduced motion, and that no name of the film reaches the page.
   Run: node oblivion-tower-desk/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");

/* An element remembers attributes, markup and listeners. Markup is not
   parsed: elements inside it exist when app.js asks for them by id. */
class El {
  constructor(id = "") { Object.assign(this, { id, attrs: {}, listeners: {}, textContent: "", innerHTML: "" }); }
  get children() { return []; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.box[0], height: this.box[1] }; }
  setPointerCapture() {}
  focus() { this.focused = true; }
  closest(sel) { return sel.includes("[data-do]") && this.attrs["data-do"] ? this : sel.includes("[role=tab]") && this.attrs.role === "tab" ? this : null; }
  fire(type, more = {}) { (this.listeners[type] || []).forEach((fn) => fn({ target: this, pointerId: 1, pointerType: "mouse", buttons: 1, preventDefault() {}, ...more })); }
}

function open({ reduced = false, narrow = false } = {}) {
  const ids = new Map(), timers = new Map(), page = new El("document"), window = new El("window");
  const $ = (id) => { if (!ids.has(id)) ids.set(id, new El(id)); return ids.get(id); };
  $("mapSvg").box = narrow ? [360, 532] : [906, 720];
  $("droneSvg").box = [1280, 536];
  $("shipSvg").box = [1280, 720];
  for (const v of ["table", "ship", "drone"]) $("tab-" + v).attrs.role = "tab";
  let frame = null, clock = 0, timer = 0;
  Object.assign(window, {
    matchMedia: (q) => ({ matches: q.includes("reduced") ? reduced : narrow, addEventListener() {} }),
    requestAnimationFrame(fn) { assert.strictEqual(frame, null, "one frame at a time"); frame = fn; },
    setTimeout(fn, ms) { timers.set(++timer, { fn, at: clock + ms }); return timer; },
    clearTimeout(n) { timers.delete(n); },
  });
  page.getElementById = $;
  const context = vm.createContext({ window, document: page, console });
  for (const file of ["shapes.js", "app.js"]) vm.runInContext(read(file), context, { filename: file });
  const app = window.WATCHTOWER;
  const p = {
    app, S: app.S, $, ids,
    say: () => $("say").textContent,
    key(key, target = new El()) { window.fire("keydown", { key, target }); },
    up(key) { window.fire("keyup", { key }); },
    press(name) { const b = new El(); b.attrs["data-do"] = name; page.fire("click", { target: b }); },
    pass(ms) {
      for (const end = clock + ms; clock < end;) {
        clock += 20;
        for (const [n, t] of [...timers]) if (t.at <= clock) { timers.delete(n); t.fn(); }
        const fn = frame;
        frame = null;
        fn(clock);
      }
    },
    /* a point of the map, in blocks, as the pointer sees it */
    at(c, r) {
      const [x, y, w, h] = $("mapSvg").getAttribute("viewBox").split(" ").map(Number), box = $("mapSvg").box;
      return { clientX: ((800 / 3 + c * 50 / 3 - x) / w) * box[0], clientY: ((70 / 3 + r * 50 / 3 - y) / h) * box[1] };
    },
    drone: (n) => app.S.drones.find((d) => d.n === n),
  };
  return p;
}

/* ---- the dark glass ---- */
{
  const p = open();
  assert.match(read("index.html"), /data-power="off"/);
  p.key("ArrowRight");
  assert.match(p.say(), /dark/, "nothing answers on the dark table");
  p.pass(20000);
  assert.ok(p.S.drones.every((d) => d.state !== "fallen"), "nothing falls while it is off");
  p.press("power");
  assert.strictEqual(p.$("table").getAttribute("data-power"), "on");
  assert.ok(p.$("glass").getAttribute("hidden") !== null);
  p.pass(3000);
  assert.strictEqual(p.$("clock").textContent, "00:00:03", "the link clock counts up");
  p.key("o");
  assert.strictEqual(p.S.power, 0);
}

/* ---- the grid ---- */
{
  const p = open();
  p.key("Enter");
  p.key("ArrowLeft");
  assert.match(p.say(), /^D7: /);
  assert.match(p.$("cell0").textContent, /CELL D7 OPEN AIR/);
  for (let i = 0; i < 20; i++) p.key("ArrowLeft");
  assert.match(p.say(), /^D1: closed air/, "the cursor stays on the table, and names the closed zone");
  p.press("up");
  assert.match(p.say(), /^C1/, "the four squares move it too");
  p.$("mapSvg").fire("pointermove", { ...p.at(34.6, 25.2), buttons: 0 });
  assert.match(p.$("cell0").textContent, /CELL F9/, "and so does the pointer");
  assert.ok(p.app.closed(10, 6) && !p.app.closed(25, 20) && !p.app.closed(...p.S.mast));
}

/* ---- a drone falls; hold, drag, let go: the mark reaches the ship ---- */
{
  const p = open();
  const map = p.$("mapSvg");
  p.key("Enter");
  p.pass(6100);
  const d = p.drone(238), ship = p.S.ship;
  assert.strictEqual(d.state, "fallen", "one falls after six seconds");
  assert.match(p.$("marks").innerHTML, /class="blink"/);
  assert.match(p.say(), /238 is down in C4/);

  map.fire("pointerdown", p.at(d.c, d.r));
  p.pass(200);
  assert.strictEqual(p.S.ring, null, "a short press is not a hold");
  map.fire("pointerup", p.at(d.c, d.r));
  assert.match(p.say(), /Keep the finger/);
  p.pass(300);
  assert.strictEqual(p.S.ring, null, "and the timer is gone");

  map.fire("pointerdown", p.at(d.c, d.r));
  p.pass(260);
  assert.strictEqual(p.S.ring.n, 238, "the ring appears after 0.24 s");
  map.fire("pointermove", p.at(22, 18));
  assert.ok(Math.abs(p.S.ring.c - 22) < 0.01, "and follows the finger");
  map.fire("pointerup", p.at(22, 18));
  assert.strictEqual(d.state, "fallen");
  assert.match(p.say(), /Not sent/, "letting go elsewhere sends nothing");

  map.fire("pointerdown", p.at(d.c, d.r));
  p.pass(260);
  map.fire("pointercancel");
  assert.ok(!p.S.ring && d.state === "fallen", "a cancelled touch sends nothing");

  map.fire("pointerdown", p.at(d.c, d.r));
  p.pass(260);
  map.fire("pointermove", p.at(ship.c + 1, ship.r));
  map.fire("pointerup", p.at(ship.c + 1, ship.r));
  assert.strictEqual(d.state, "known");
  assert.strictEqual(p.S.view, "table");
  p.pass(720);
  assert.strictEqual(p.S.view, "ship", "0.7 s later the ship has it");
  assert.strictEqual(p.$("hudCoords").getAttribute("display"), null);
  assert.strictEqual(p.$("markNumber").textContent, 238);
  assert.notStrictEqual(p.$("mark").getAttribute("color"), "#fe6b4b", "white first");
  p.pass(1000);
  assert.strictEqual(p.$("mark").getAttribute("color"), "#fe6b4b", "then orange");
}

/* ---- the same by keyboard, then the whole way round ---- */
{
  const p = open();
  p.key("Enter");
  p.key("d");
  assert.match(p.say(), /Enter picks up/);
  p.key("Enter");
  assert.strictEqual(p.S.ring.n, 238);
  p.key("Escape");
  assert.strictEqual(p.S.ring, null, "Esc lets go");
  p.key("Enter");
  for (let i = 0; i < 4; i++) p.key("ArrowRight");
  p.key("ArrowDown");
  p.key("ArrowDown");
  p.key("Enter");
  p.pass(720);
  assert.strictEqual(p.S.view, "ship");

  p.key("ArrowLeft");
  p.pass(500);
  p.up("ArrowLeft");
  const turned = p.S.ship.hdg;
  assert.ok(turned < 60, "holding an arrow turns the ship");
  p.pass(100);
  assert.strictEqual(p.S.ship.hdg, turned, "and letting go stops the turn");
  p.key("Enter");
  assert.strictEqual(p.S.view, "ship", "the drone cannot be woken from afar");
  p.key("f");
  p.pass(25000);
  assert.ok(p.S.ship.site, "the auto-pilot arrives");
  assert.ok(!p.app.closed(p.S.ship.c, p.S.ship.r));
  p.key("Enter");
  assert.strictEqual(p.S.view, "drone");

  p.app.look(876, 338);
  p.key("Enter");
  p.pass(40);
  assert.strictEqual(p.$("analyzing").textContent, "ANALYZING");
  p.pass(1700);
  assert.strictEqual(p.$("verdict").textContent, "REFUSED", "a goat");
  assert.strictEqual(p.drone(238).state, "known", "does not mend the drone");
  p.$("droneSvg").fire("pointermove", { clientX: 600, clientY: 190 });
  p.$("droneSvg").fire("pointerdown", { clientX: 600, clientY: 190 });
  p.pass(1700);
  assert.strictEqual(p.$("verdict").textContent, "CLEAR", "its pilot");
  assert.strictEqual(p.drone(238).state, "patrol");
  p.app.look(330, 400);
  p.key(" ");
  p.pass(1700);
  assert.match(p.say(), /Nothing warm/);
  p.key("t");
  assert.strictEqual(p.S.view, "table");
  p.pass(24100);
  assert.strictEqual(p.drone(311).state, "fallen", "later another one falls");
}

/* ---- the ship: storm, return, dragging ---- */
{
  const p = open();
  p.key("F2");
  assert.strictEqual(p.$("hudCruise").getAttribute("display"), null);
  assert.deepStrictEqual([p.$("aSpdNow").textContent, p.$("heading").textContent], [330, 70]);
  p.pass(2000);
  assert.strictEqual(p.S.ship.c, 28.6, "it holds until somebody steers");
  p.key("f");
  assert.match(p.say(), /No mark/);
  p.$("shipSvg").fire("pointerdown", { clientX: 600, clientY: 300 });
  p.$("shipSvg").fire("pointermove", { clientX: 646, clientY: 300 });
  p.$("shipSvg").fire("pointerup");
  assert.ok(Math.abs(p.S.ship.hdg - 59.9) < 0.1, "the scale follows the finger");
  Object.assign(p.S.ship, { hdg: 315 });
  p.pass(16000);
  assert.strictEqual(p.$("hudStorm").getAttribute("display"), null, "north-west is closed air");
  assert.match(p.$("stormNote").textContent, /^OPEN AIR IN \d+\.\d KM$/);
  p.press("home");
  p.pass(26000);
  assert.match(p.say(), /Back at station 31/);
  assert.ok(Math.hypot(p.S.ship.c - 32.4, p.S.ship.r - 22.6) < 1);
}

/* ---- the rest of the table ---- */
{
  const p = open();
  p.key("Enter");
  p.key("3");
  assert.strictEqual(p.$("mapLayer").getAttribute("display"), "none");
  assert.match(p.$("feedLayer").innerHTML, /PORT B/);
  const t = p.S.clip.t;
  p.pass(1000);
  assert.ok(p.S.clip.t > t + 0.9);
  p.press("play");
  const held = p.S.clip.t;
  p.pass(500);
  assert.strictEqual(p.S.clip.t, held, "pause");
  p.press("reverse");
  p.pass(500);
  assert.ok(p.S.clip.t < held);
  p.key("1");
  assert.strictEqual(p.$("mapLayer").getAttribute("display"), null);
  p.key("r");
  p.key("r");
  p.pass(1500);
  assert.ok(p.S.deck > 40 && p.S.deck < 50, "a quarter turn takes three seconds");
  p.pass(1600);
  assert.strictEqual(p.$("deckAngle").textContent, "90°", "and a second press during it does not add up");
  p.key("s");
  assert.ok(p.S.shore);
  p.key("k");
  assert.strictEqual(p.$("portrait").getAttribute("display"), "none", "no link, no portrait");
  p.pass(1000);
  assert.strictEqual(p.$("clock").textContent, "00:00:00", "and its clock stops at zero");
}

/* ---- focused controls keep Enter; tabs move with arrows ---- */
{
  const p = open(), tab = p.$("tab-table");
  p.key("Enter", tab);
  assert.strictEqual(p.S.power, 0, "Enter on a tab does not switch the table on");
  p.key("ArrowRight", tab);
  assert.strictEqual(p.S.view, "ship");
  assert.ok(p.$("tab-ship").focused);
}

/* ---- narrow screens: a window of the map that follows ---- */
{
  const p = open({ narrow: true }), left = () => +p.$("mapSvg").getAttribute("viewBox").split(" ")[0];
  p.key("Enter");
  p.app.fall(238);
  p.key("a");
  p.key("Enter");
  const from = left();
  for (let i = 0; i < 8; i++) p.key("ArrowRight");
  assert.ok(left() > from, "carrying to the right brings the rest of the map");
  p.key("Escape");
  p.$("mapSvg").fire("pointerdown", { ...p.at(p.S.ship.c + 6, 14), pointerType: "touch" });
  const there = left();
  p.$("mapSvg").fire("pointermove", { clientX: 300, clientY: 200 });
  p.$("mapSvg").fire("pointermove", { clientX: 340, clientY: 200 });
  assert.notStrictEqual(left(), there, "dragging an empty place moves the map");
}

/* ---- reduced motion ---- */
{
  const p = open({ reduced: true });
  p.key("Enter");
  const before = p.S.drones[4].c;
  p.pass(2000);
  assert.strictEqual(p.S.drones[4].c, before, "drones stay put");
  p.key("r");
  p.pass(40);
  assert.strictEqual(p.S.deck, 90, "the deck turns at once");
  assert.match(read("style.css"), /prefers-reduced-motion: reduce[\s\S]*\.blink[^{]*\{ animation: none/);
}

/* ---- nothing of the film on the page, nothing from outside ---- */
{
  const p = open();
  p.key("Enter");
  let page = read("index.html").replace("../docs/oblivion-tower-desk.html", ""); // the address of its sheet is no text
  for (const kind of ["sky", "ship", "map"]) { p.app.feed(kind); page += p.$("feedLayer").innerHTML; }
  for (const el of p.ids.values()) page += " " + el.innerHTML + " " + el.textContent;
  assert.ok(page.length > 100000);
  assert.doesNotMatch(page, /oblivion|\btet\b|tetvision|skytower|bubbleship|\bvika\b|\bjack\b|harper|\bsally\b|\bscavs?\b|tech.?49|hydro|A1 ?XX|paradise|effective team/i);
  assert.doesNotMatch(page, />\s*(49|52|166|172)\s*</, "no numbers of the story");
  assert.doesNotMatch(page + read("style.css"), /https?:\/\//);
  assert.doesNotMatch(page, /undefined|NaN/);
}

console.log("oblivion-tower-desk/test.js: all assertions passed");
