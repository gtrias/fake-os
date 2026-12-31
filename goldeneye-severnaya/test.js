"use strict";
/* DOM-stub test for goldeneye-severnaya/app.js, same approach as
   wopr/test.js: no jsdom, the page has no build step. Covers the way through:
   password from its clue, table, dish, passes, mirror, fault, visor and proof;
   by keyboard, by pointer and by the two text fields; refusals, reduced motion,
   narrow screens, sound off by default, and that no protected name reaches the
   page.
   Run: node goldeneye-severnaya/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const HTML = read("index.html");
const IDS = new Set([...HTML.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));

/* One page per call, with its own clock at 20 frames per second. */
function open({ reduced = false, narrow = false } = {}) {
  const ids = new Map(), listeners = {};
  let now = 0, waiting = [], audio = 0;
  const document = { activeElement: null };
  class El {
    constructor(id, tag) { Object.assign(this, { id, tagName: tag, attrs: {}, on: {}, hidden: false, disabled: false, textContent: "", innerHTML: "", value: "" }); this.style = { setProperty: (k, v) => { this.style[k] = v; } }; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.on[type] ??= []).push(fn); }
    getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 416 }; }
    fire(type, more = {}) { if (!(this.disabled && type === "click")) (this.on[type] || []).forEach((fn) => fn({ target: { closest: () => null }, preventDefault() {}, ...more })); }
  }
  const $ = (id) => {
    /* ids come from the page or from the drawings the script writes */
    assert.ok(IDS.has(id) || [...ids.values()].some((n) => n.innerHTML.includes(`id="${id}"`)), "no element with id " + id);
    if (!ids.has(id)) ids.set(id, new El(id, new RegExp(`<button[^>]*id="${id}"`).test(HTML) ? "BUTTON" : new RegExp(`<input[^>]*id="${id}"`).test(HTML) ? "INPUT" : "DIV"));
    return ids.get(id);
  };
  document.getElementById = $;
  const window = {
    addEventListener(type, fn) { (listeners[type] ??= []).push(fn); },
    matchMedia: (q) => ({ matches: /motion/.test(q) ? reduced : narrow, addEventListener() {} }),
    requestAnimationFrame(fn) { waiting.push(fn); },
    AudioContext: class { constructor() { audio++; } resume() {} },
  };
  const context = vm.createContext({ window, document, console, setTimeout: (fn) => fn() });
  for (const f of ["shapes.js", "app.js"]) vm.runInContext(read(f), context, { filename: f });
  const page = {
    app: window.SNOWDRIFT, $, context,
    say: (v) => $(v + "Say").textContent,
    art: (id) => $(id).innerHTML,
    shows: (id, text) => $(id).innerHTML.includes(`data-text="${text}"`),
    press(...keys) { for (const key of keys) listeners.keydown.forEach((fn) => fn({ key, target: { tagName: "BODY" }, preventDefault() {} })); },
    pressIn(tagName, key) { listeners.keydown.forEach((fn) => fn({ key, target: { tagName }, preventDefault() {} })); },
    hit(screen, act, arg = null) { $(screen).fire("click", { target: { closest: () => ({ getAttribute: (k) => (k === "data-do" ? act : arg) }) } }); },
    enter(id, value) { $(id).value = value; document.activeElement = $(id); $(id).fire("input"); },
    pass(ms) { for (const end = now + ms; now < end;) { now += 50; const run = waiting; waiting = []; run.forEach((fn) => fn(now)); } },
    pending: () => waiting.length,
    audio: () => audio,
  };
  page.login = () => page.press(..."walrus", "Enter", "Enter");
  page.send = () => { page.login(); page.press("l", "Enter", "Enter", "ArrowRight", "ArrowRight", "ArrowDown", "Enter"); };
  return page;
}

/* ---- the password, from its clue ---- */
{
  const p = open(), { S } = p.app;
  assert.ok(p.shows("deskArt", "Enter Password:"));
  assert.match(p.say("desk"), /wearing yellow.*6 letters/);
  assert.strictEqual(p.audio(), 0);
  p.press("Enter");
  assert.strictEqual(S.wrong, 0, "an empty word is not a try");
  p.press(..."seal", "Enter");
  assert.strictEqual(S.step, "lock");
  assert.ok(p.shows("deskArt", "NOT THAT ONE") && p.shows("deskArt", "W_____"));
  for (let i = 0; i < 9; i++) p.press("x", "Enter");
  assert.match(p.say("desk"), /W A L R U _/, "the last letter is never given");
  p.press("ArrowDown");
  assert.match(p.say("desk"), /less you see.*5 letters/);
  assert.strictEqual(S.wrong, 0);
  p.press(..."nightt", "Backspace", "Enter");
  assert.strictEqual(S.step, "granted");
  assert.ok(p.shows("deskArt", "THE NIGHT IS MINE") && p.shows("deskArt", "GRANTED"));
  p.press("Enter");
  assert.strictEqual(S.step, "table");
  /* every clue opens the desk */
  p.app.CLUES.forEach((c, i) => {
    const q = open();
    for (let k = 0; k < i; k++) q.$("clue").fire("click");
    q.enter("word", c.word.toLowerCase());
    q.$("submit").fire("click");
    assert.strictEqual(q.app.S.step, "granted", c.word);
  });
}

/* ---- the table: rows off the map are refused, digits and harbours fill it ---- */
{
  const p = open(), { S } = p.app;
  p.login();
  p.press("Enter");
  assert.ok(p.shows("deskArt", "ROW 3 IS OFF THE MAP"));
  assert.ok(!S.plotted);
  assert.match(p.say("desk"), /Row 3: off the map/);
  p.press(..."020000000", "ArrowRight", ..."090000000");
  assert.deepStrictEqual([...S.rows[2]], ["020000000", "090000000"]);
  assert.match(p.say("desk"), /Row 3: no harbour/);
  p.press("Backspace");
  assert.strictEqual(S.rows[2][1], "090000000");
  p.press("Enter");
  assert.ok(S.plotted && p.shows("deskArt", "SEND ORBIT"));
  p.press("l");
  assert.ok(!S.plotted, "a change asks for a new plot");
  assert.match(p.say("desk"), /Row 3: HOLMEN OUTER LIGHT/);
  p.press("l", "l", "l", "l", "l", "l");
  assert.strictEqual(new Set(S.rows.map((r) => r.join())).size, 3, "no harbour twice");
  /* the field of the console, and out of range values */
  p.hit("deskScreen", "pick", "00");
  p.enter("cell", "361:000:000");
  assert.match(p.say("desk"), /Row 1: off the map/);
  p.enter("cell", "018");
  assert.strictEqual(S.rows[0][0], "018000000");
  p.press("ArrowUp");
  assert.strictEqual(S.row, 2, "rows go round");
  p.pressIn("INPUT", "ArrowLeft");
  assert.strictEqual(S.row * 2 + S.col, 4, "arrows inside the field stay in the field");
  p.pressIn("BUTTON", "Enter");
  assert.ok(!S.plotted, "Enter on a button is the button's");
}

/* ---- harbours sit on the traced coast ---- */
{
  const p = open();
  const gaps = vm.runInContext(`window_HARBOURS.map((h) => { const lon = h.long / 1e6, [x, y] = toWall(lon > 180 ? lon - 360 : lon, h.lat / 1e6 - 90); return Math.min(...COAST.flat().map((q) => Math.hypot(q[0] - x, q[1] - y))); })`, Object.assign(p.context, { window_HARBOURS: p.app.HARBOURS }));
  assert.ok(gaps.every((g) => g < 12), "off the coast: " + gaps.map(Math.round));
}

/* ---- the room follows the table, up to the fault; the visor finds the cause ---- */
{
  const p = open(), { S, R, V } = p.app;
  p.login();
  p.press("l", "Enter", "Enter");
  assert.strictEqual(S.step, "uplink");
  assert.ok(p.$("transmit").disabled);
  p.press("Enter");
  assert.strictEqual(R.phase, "idle", "a dish that is off sends nothing");
  p.press("ArrowRight", "ArrowRight", "ArrowDown");
  assert.ok(p.shows("deskArt", "PLEASE SEND"));
  p.press("Enter");
  assert.strictEqual(p.$("view-room").hidden, false);
  assert.strictEqual(p.$("view-desk").hidden, true);
  const sent = JSON.stringify(S.rows);
  assert.strictEqual(JSON.stringify(R.rows), sent);
  assert.ok(p.shows("passArt", "MOVING") && p.shows("passArt", "DUE") && p.shows("passArt", "015:087:215"));
  const seen = new Set();
  for (let t = 0; t < 12000; t += 100) { p.pass(100); seen.add(R.phase + R.leg); }
  for (const s of ["pass0", "hold0", "pass1", "hold1", "pass2", "hold2", "ready2"]) assert.ok(seen.has(s), s);
  assert.ok(p.shows("leftArt", "ON STATION") && p.shows("leftArt", "LAT 148.900"));
  p.pass(20000);
  assert.strictEqual(R.phase, "ready", "the mirror waits for the visitor");
  assert.strictEqual(p.pending(), 0, "nothing runs while it waits");
  p.press("Enter");
  p.pass(2000);
  assert.strictEqual(R.phase, "opening");
  assert.ok(p.shows("wallArt", "S 084.215.369") || p.shows("wallArt", "S 084.215.368"), "light is paid back");
  p.pass(3000);
  assert.strictEqual(R.phase, "fault");
  assert.ok(p.shows("wallArt", "BEARING") && p.shows("wallArt", "OBSTRUCTION") && p.shows("leftArt", "STUCK FAST") && p.shows("rightArt", "ring"));
  assert.strictEqual(S.ring, false, "the walrus has lost its ring");
  p.press("F1", "Enter", "Enter");
  assert.ok(p.shows("deskArt", "FREE THE DISH FIRST"));

  p.press("F3", "p");
  assert.match(p.say("visor"), /nothing that explains/);
  assert.strictEqual(R.phase, "fault");
  p.pass(400);
  assert.ok(p.shows("visorArt", "03.17.00."));
  while (V.x < 60) p.press("ArrowRight");
  while (V.y < 40) p.press("ArrowDown");
  assert.match(p.say("visor"), /Zoom in/);
  p.press("p");
  assert.strictEqual(R.phase, "fault", "too far away for a proof");
  p.press("+", "+", "+");
  while (V.x > 80) p.press("ArrowLeft");
  while (V.y > 60) p.press("ArrowUp");
  assert.match(p.say("visor"), /There it is/);
  p.press("p");
  assert.match(p.say("visor"), /one swim ring/);
  assert.strictEqual(R.phase, "idle");
  assert.ok(S.ring);
  p.press("F2");
  assert.match(p.say("room"), /pulled the ring/);
  p.pass(100);
  assert.strictEqual(p.pending(), 0, "the clock of the visor stops with it");
  p.press("r");
  assert.strictEqual(S.step, "lock");
  assert.match(p.say("desk"), /less you see/, "another clue the next night");
}

/* ---- the same by pointer ---- */
{
  const p = open(), { S, R, V } = p.app;
  p.enter("word", "Walrus!");
  assert.strictEqual(S.typed, "WALRUS");
  p.$("submit").fire("click");
  p.$("deskScreen").fire("click");
  p.hit("deskScreen", "pick", "20");
  p.$("harbour").fire("click");
  p.hit("deskScreen", "action");
  p.hit("deskScreen", "action");
  for (const act of ["trimRight", "trimRight", "trimDown", "transmit"]) p.hit("deskScreen", act);
  assert.strictEqual(R.phase, "pass");
  p.hit("roomScreen", "look", "3");
  assert.strictEqual(R.look, 3);
  p.hit("roomScreen", "look", "3");
  assert.strictEqual(R.look, 0, "a second click goes back");
  p.pass(12000);
  p.hit("roomScreen", "lamp");
  p.pass(4300);
  assert.strictEqual(R.phase, "fault");
  p.$("tab-visor").fire("click");
  const at = { clientX: 500 + (66 - V.x) * 0.25, clientY: 216 + (44 - V.y) * 0.25 };
  p.$("visorScreen").fire("pointerdown", at);
  p.$("visorScreen").fire("click", at);
  assert.ok(Math.abs(V.x - 66) < 1 && Math.abs(V.y - 44) < 1, "a click aims there");
  p.hit("visorScreen", "zoom", "4");
  p.hit("visorScreen", "print");
  assert.strictEqual(R.phase, "idle");
  p.$("visorScreen").fire("pointerdown", { clientX: 100, clientY: 100 });
  p.$("visorScreen").fire("pointermove", { clientX: 200, clientY: 100 });
  assert.ok(V.x < 60, "dragging moves the view");
}

/* ---- a table sent while the dish jams does not get through ---- */
{
  const p = open(), { S, R } = p.app;
  p.send();
  p.pass(12000);
  p.press("Enter", "F1", "Enter", "Enter", "ArrowRight", "ArrowRight", "ArrowDown");
  p.pass(4300);
  assert.strictEqual(R.phase, "fault");
  p.press("Enter");
  assert.strictEqual(R.phase, "fault");
  assert.strictEqual(S.step, "table");
}

/* ---- reduced motion: the mirror steps from stop to stop, the clock stands ---- */
{
  const p = open({ reduced: true }), { R } = p.app;
  p.send();
  const first = p.art("passArt");
  p.pass(1000);
  assert.strictEqual(R.phase, "pass");
  assert.strictEqual(p.art("passArt"), first, "nothing moves on the wall during a pass");
  p.pass(11000);
  assert.strictEqual(R.phase, "ready");
  p.press("F3");
  assert.strictEqual(p.pending(), 0);
  const css = read("style.css"), rule = css.slice(css.indexOf("prefers-reduced-motion"));
  for (const [, name] of css.matchAll(/\n\.(\w+) \{ animation:/g)) assert.ok(rule.includes("." + name), name + " stops too");
}

/* ---- narrow screens: the window follows the step ---- */
{
  const p = open({ narrow: true }), { R } = p.app;
  const width = (id) => Number(p.$(id).attrs.viewBox.split(" ")[2]);
  assert.ok(width("deskScreenSvg") < 1100);
  p.send();
  assert.strictEqual(R.look, 2, "the map while it moves");
  p.pass(12000);
  assert.strictEqual(R.look, 4, "the lamp when it can be opened");
  p.press("0");
  assert.strictEqual(width("roomScreenSvg"), 1920);
}

/* ---- nothing protected reaches the page ---- */
{
  const page = ["index.html", "app.js", "shapes.js", "style.css"].map(read).join("\n").replace("../docs/goldeneye-severnaya.html", ""); // the address of its sheet is no text
  for (const word of [/golden\s*eye/i, /\b007/, /james bond/i, /\bibm\b/i, /os\/2/i, /severnaya/i, /janus/i, /petya/i, /mischa/i, /boris/i, /natalya/i, /invincible/i, /antenna malfunction/i, /in position/i, /london/i, /petersburg/i, /havana/i, /currency/i]) {
    assert.ok(!word.test(page), "protected: " + word);
  }
  assert.ok(!/https?:\/\//.test(page), "no outside addresses");
  assert.ok(!/refs\/|compare\//.test(page), "no frames on the page");
}

console.log("goldeneye-severnaya/test.js: all assertions passed");
