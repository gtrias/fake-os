"use strict";
/* DOM-stub test for bsg-dradis/app.js, same approach as wopr/test.js: no
   jsdom, the page has no build step. Covers a whole watch by keyboard (ask,
   tell friend from foe, alert, hold out, put out a fire, key, jump, confirm),
   the same by pointer, what happens when the visitor errs or does nothing, the
   link between computers, prefers-reduced-motion, narrow screens, sound off by
   default, and that no protected name reaches the page.
   Run: node bsg-dradis/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");
const HTML_IDS = new Set([...read("index.html").matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));

class El {
  constructor(tag) {
    Object.assign(this, { tagName: tag, children: [], parentNode: null, attrs: {}, listeners: {}, hidden: false, disabled: false, textContent: "" });
    this.style = { setProperty: (k, v) => { this.style[k] = String(v); }, getPropertyValue: (k) => this.style[k] ?? "" };
  }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  remove() { this.parentNode.children = this.parentNode.children.filter((x) => x !== this); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  closest() { return this.tagName === "button" ? this : null; }
  click() { if (!this.disabled) (this.listeners.click || []).forEach((fn) => fn({ target: this })); }
  all(test, out = []) {
    if (test(this)) out.push(this);
    this.children.forEach((c) => c.all(test, out));
    return out;
  }
  withClass(re) { return this.all((n) => re.test(n.attrs.class || "")); }
}

/* One page per call, with its own clock. */
function open({ reduced = false, narrow = false } = {}) {
  const ids = new Map();
  const $ = (id) => {
    assert.ok(HTML_IDS.has(id), "no such id in index.html: " + id);
    if (!ids.has(id)) ids.set(id, new El(/Screen$|^keyPost$|^ventPlate$|^say$|^card$|^keys-|^view-|onitor$|^plotter$/.test(id) ? "div" : "button"));
    return ids.get(id);
  };
  let now = 0, waiting = null, audio = 0;
  const window = {
    listeners: {},
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    matchMedia: (q) => ({ matches: /motion/.test(q) ? reduced : narrow, addEventListener() {} }),
    requestAnimationFrame(fn) { assert.strictEqual(waiting, null, "only one frame is pending"); waiting = fn; },
    AudioContext: class {
      constructor() { audio++; this.currentTime = 0; }
      resume() {}
      createOscillator() { return { frequency: {}, connect: (n) => n, start() {}, stop() {} }; }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (n) => n }; }
    },
  };
  const body = new El("body");
  const context = vm.createContext({ window, console, setTimeout: () => 0, document: { body, getElementById: $, createElementNS: (_, t) => new El(t) } });
  for (const file of ["shapes.js", "app.js"]) vm.runInContext(read(file), context, { filename: file });
  const page = {
    $, context, body, app: window.PATROL, game: window.PATROL.game,
    say: () => $("say").textContent,
    press(...keys) { for (const key of keys) window.listeners.keydown.forEach((fn) => fn({ key, target: body, preventDefault() {} })); },
    pass(seconds) {
      for (const end = now + seconds * 1000 - 1; now < end;) {
        now += 50;
        const fn = waiting;
        waiting = null;
        fn(now);
      }
    },
    chosen: () => page.game.contacts.find((c) => c.id === page.game.pick),
    /* goes to a contact with the arrows, as a visitor would */
    reach(c) { for (let i = 0; i < 12 && page.chosen() !== c; i++) page.press("ArrowRight"); assert.strictEqual(page.chosen(), c); },
    audio: () => audio,
  };
  page.pass(0.05);
  return page;
}

/* ---- a whole watch by keyboard ---- */
{
  const p = open(), g = p.game, scope = () => p.$("radarScreen").children[0].attrs.class;
  assert.strictEqual(g.phase, "watch");
  assert.strictEqual(scope(), "scope", "the frame is ochre");
  assert.strictEqual(g.mode, "dome");
  assert.match(p.say(), new RegExp(g.word));
  assert.ok(g.contacts.every((c) => c.mark === "ours"), "the first three are ours");

  p.pass(3.2);
  const friend = g.contacts.find((c) => !c.mark);
  assert.strictEqual(p.chosen(), friend, "a new contact is chosen when nothing else waits");
  assert.strictEqual(p.$("badge-radar").textContent, "1 new");
  p.press("q");
  assert.strictEqual(friend.reply, null, "the answer takes a moment");
  p.pass(1.5);
  assert.strictEqual(friend.reply, g.word);
  p.press("f");
  assert.strictEqual(friend.mark, "ours");

  p.pass(4);
  const foe = g.contacts.find((c) => !c.mark);
  p.reach(foe);
  p.press("q");
  p.pass(1.5);
  assert.notStrictEqual(foe.reply, g.word);
  p.press("h");
  assert.strictEqual(foe.mark, "foe");
  assert.match(p.say(), /Sound the alert/);
  p.pass(0.2);
  const blip = p.$("radarScreen").withClass(/^press blip foe/);
  assert.strictEqual(blip.length, 1, "the hostile contact is drawn as one");

  assert.strictEqual(g.clock, p.app.TIME.clock, "the clock waits for the alert");
  p.press("a");
  assert.strictEqual(scope(), "scope alert", "the frame turns red");
  assert.strictEqual(g.mode, "fan");
  assert.strictEqual(g.phase, "charge");
  p.press("v");
  assert.strictEqual(g.mode, "dome", "the visitor can still choose the view");
  p.press("a");
  assert.ok(g.alert, "no standing down before the jump");

  p.press("2", "j");
  assert.match(p.say(), /button is dark/);
  p.press("k", "k");
  assert.strictEqual(g.key, "in", "the key does not turn before zero");
  const lit = p.$("radarScreen").withClass(/^cap$/).length;
  assert.ok(lit > 5, "the clock shows figures");

  /* hold out: mark what comes, put out the fire that stops the clock */
  p.pass(18);
  assert.ok(!g.contacts.includes(foe), "the guns take a marked hostile");
  while (!g.sections[1].burning) p.pass(0.5);
  const held = g.clock;
  p.pass(2);
  assert.strictEqual(g.clock, held, "a fire in the drive room holds the clock");
  assert.match(p.$("badge-damage").textContent, /fire/);
  p.press("3");
  assert.strictEqual(g.section, 1, "the board opens on the fire");
  assert.strictEqual(p.$("boardScreen").withClass(/zone fire/).length, g.sections.filter((s) => s.burning).length);
  p.press("c");
  p.pass(5.2);
  assert.strictEqual(g.sections[1].crew, 0);
  p.press("k");
  assert.ok(g.sections[1].open);
  assert.strictEqual(p.$("boardScreen").withClass(/zone open/).length, 1, "the lamps go out");
  assert.strictEqual(g.tally.lost, 0, "nobody was inside");
  p.pass(4.2);
  assert.ok(!g.sections[1].burning);
  p.press("k");
  assert.ok(!g.sections[1].open);
  assert.match(p.say(), /closed and sound/);

  for (let i = 0; i < 90 && g.phase === "charge"; i++) {
    p.pass(1);
    g.sections.forEach((s, n) => { if (s.burning !== s.open) { g.section = n; p.press("3", "k"); } });
    const c = g.contacts.find((x) => !x.mark);
    if (c) { p.press("1"); p.reach(c); p.press(c.kind === "ours" ? "f" : "h"); }
  }
  assert.strictEqual(g.phase, "ready");
  assert.strictEqual(g.clock, 0);
  p.press("2", "j");
  assert.strictEqual(g.phase, "ready", "no jump without the key turned");
  p.press("k");
  assert.strictEqual(g.key, "turned");
  assert.ok(p.$("keyPost").withClass(/blink/).length, "the button lights up");
  p.press("j");
  assert.strictEqual(g.phase, "fix");
  assert.strictEqual(g.contacts.length, 0, "the radar is empty after the jump");
  assert.ok(p.$("monitor").hidden && !p.$("plotter").hidden);
  assert.strictEqual(p.body.attrs.class, "leap");

  const plot = p.$("plotScreen").children[0];
  p.press("s");
  assert.strictEqual(g.sights, 0, "sights wait for the plotter");
  p.pass(2.5);
  assert.match(plot.attrs.class, /zoomed/, "the plotter moves closer by itself");
  assert.ok(plot.withClass(/^blink$/).length === 1, "the triangle blinks");
  p.press("s", "s", "Enter");
  assert.strictEqual(g.phase, "fix", "two sights are not enough");
  p.press("s", "Enter");
  assert.strictEqual(g.phase, "done");
  assert.strictEqual(plot.withClass(/^blink$/).length, 0);
  assert.match(p.say(), /Position confirmed/);
  p.press("a");
  assert.ok(!g.alert);
  p.press("n", "1");
  assert.strictEqual(g.phase, "watch");
  assert.strictEqual(g.watch, 2);
  assert.strictEqual(scope(), "scope");
}

/* ---- the same by pointer ---- */
{
  const p = open(), g = p.game;
  p.pass(3.2);
  const c = g.contacts.at(-1);
  const blips = p.$("radarScreen").withClass(/^press blip/);
  assert.strictEqual(blips.length, 4);
  blips[0].click();
  assert.strictEqual(p.chosen(), g.contacts[0], "a click on the radar chooses");
  blips[3].click();
  p.$("ask").click();
  p.pass(1.5);
  p.$("ours").click();
  assert.strictEqual(c.mark, "ours");
  p.$("alert").click();
  assert.ok(g.alert);
  p.$("tab-jump").click();
  p.$("keyPost").withClass(/^press$/)[0].click();
  assert.strictEqual(g.key, "in", "the drawn key can be pressed");
  p.$("tab-damage").click();
  p.$("boardScreen").withClass(/^press zone/)[4].click();
  assert.strictEqual(g.section, 4);
  p.$("fore").click();
  assert.strictEqual(g.section, 5);
  assert.ok(p.$("vent").disabled, "a sound section is not vented");
  Object.assign(g, { clock: 0.01, salvo: 2 });       /* no more salvos: straight to zero */
  p.pass(0.2);
  p.$("tab-jump").click();
  p.$("key").click();
  p.$("jump").click();
  p.pass(2.5);
  for (const id of ["sight", "sight", "sight", "confirm"]) p.$(id).click();
  assert.strictEqual(g.phase, "done");
}

/* ---- answers never lie: ours give the word, the rest do not ---- */
{
  const p = open(), g = p.game;
  for (let watch = 0; watch < 12; watch++) {
    p.app.step(40);
    for (const c of g.contacts.filter((x) => !x.mark)) { g.pick = c.id; p.press("1", "q"); }
    p.app.step(1.3);
    for (const c of g.contacts.filter((x) => x.reply)) assert.strictEqual(c.reply === g.word, c.kind === "ours", `${c.name} in watch ${g.watch}`);
    p.press("n");
  }
}

/* ---- mistakes ---- */
{
  const p = open(), g = p.game;
  p.pass(3.2);
  const friend = p.chosen();
  p.press("h");
  p.pass(3.2);
  assert.strictEqual(friend.mark, "ours", "a friend marked hostile calls in");
  assert.strictEqual(g.tally.wrong, 1);

  while (g.contacts.every((c) => c.kind === "ours")) p.pass(1);
  const foe = g.contacts.find((c) => c.kind === "foe");
  p.reach(foe);
  p.press("f", "a");
  while (g.contacts.includes(foe)) p.pass(1);
  assert.ok(g.tally.hits >= 1, "a hostile marked friend comes through");
  assert.strictEqual(g.sections.some((s) => s.burning), true);

  const s = g.sections.find((x) => x.burning);
  g.section = g.sections.indexOf(s);
  const crew = s.crew;
  p.press("3", "k");
  assert.strictEqual(g.tally.lost, crew, "venting with people inside loses them");
  p.press("k");
  assert.ok(s.burning, "closed too soon, it still burns");
}

/* ---- doing nothing: fires spread and the ship is lost ---- */
{
  const p = open(), g = p.game;
  p.app.step(400);
  assert.strictEqual(g.phase, "lost");
  const before = g.time;
  p.press("a", "2", "k", "j", "4", "l", "3", "k");
  assert.strictEqual(g.key, "out", "nothing works after that");
  p.pass(1);
  assert.ok(g.time >= before);
  p.press("n");
  assert.strictEqual(g.phase, "watch");
  assert.ok(g.sections.every((s) => !s.burning));
}

/* ---- linked computers: quick, but the walls fall ---- */
{
  const p = open(), g = p.game, T = p.app.TIME;
  p.press("4", "l");
  assert.ok(!g.linked, "there is nothing to work out before the alert");
  p.press("a", "l");
  assert.ok(g.linked);
  p.pass(2);
  assert.ok(Math.abs(T.clock - g.clock - 6) < 0.4, "three times as fast");
  assert.strictEqual(g.fallen, 0);
  p.pass(1.2);
  assert.strictEqual(g.fallen, 1);
  assert.strictEqual(p.$("wallScreen").withClass(/column down/).length, 1);
  p.press("l");
  p.pass(5);
  assert.strictEqual(g.fallen, 1, "cut in time, the walls hold");
  p.press("l");
  g.clock = 50.5;
  g.salvo = 2;
  p.pass(3.1);
  g.clock = 40;
  while (g.linked) p.pass(0.1);
  assert.strictEqual(g.fallen, 5);
  assert.ok(g.clock > 20, "the clock goes back");
  p.press("l");
  assert.ok(!g.linked, "no second chance without walls");
}

/* ---- pause ---- */
{
  const p = open();
  p.press("p");
  const t = p.game.time;
  p.pass(5);
  assert.strictEqual(p.game.time, t);
  p.press("p");
  p.pass(1);
  assert.ok(p.game.time > t);
}

/* ---- prefers-reduced-motion: no flash, no zoom, no racing figures ---- */
{
  const p = open({ reduced: true }), g = p.game;
  p.press("a", "2");
  p.pass(1.4);
  const parts = p.context.window.PATROL.TIME.clock - g.clock;
  assert.ok(parts > 1);
  Object.assign(g, { clock: 0.01, salvo: 2 });       /* no more salvos: straight to zero */
  p.pass(0.1);
  p.press("k", "k", "j");
  assert.strictEqual(g.zoom, 1, "the plotter is already close");
  assert.notStrictEqual(p.body.attrs.class, "leap");
  assert.match(read("style.css"), /prefers-reduced-motion: reduce\)[^@]*animation: none/);
}

/* ---- narrow screens show the working part ---- */
{
  const wide = open(), p = open({ narrow: true });
  const width = (q, id) => Number(q.$(id).children[0].attrs.viewBox.split(" ")[2]);
  assert.ok(width(p, "radarScreen") < width(wide, "radarScreen"));
  assert.strictEqual(Number(p.$("monitor").style["--w"]), width(p, "radarScreen"), "the monitor takes the shape of the drawing");
  p.press("3");
  const box = p.$("boardScreen").children[0].attrs.viewBox;
  for (let i = 0; i < 6; i++) p.press("ArrowRight");
  assert.notStrictEqual(p.$("boardScreen").children[0].attrs.viewBox, box, "the board follows the section");
}

/* ---- sound is off until asked for; every drawn character has a glyph ---- */
{
  const p = open();
  p.pass(9);
  p.press("a");
  assert.strictEqual(p.audio(), 0);
  p.press("m");
  assert.strictEqual(p.audio(), 1);
  const missing = vm.runInContext(`(() => { const drawn = SECTIONS.join("") + "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -.:/%"; return [...drawn].filter((c) => !(c in GLYPHS)); })()`, p.context);
  assert.strictEqual(missing.length, 0);
}

/* ---- nothing protected on the page (the title is a credit) ---- */
{
  const page = ["index.html", "app.js", "shapes.js", "style.css"].map(read).join("\n")
    .replaceAll("Battlestar Galactica, the miniseries (2003)", "").replaceAll("Battlestar Galactica, the\n   miniseries (2003)", "")
    .replace(/(refs\/)?bsg-dradis[/.]?/g, "").replace(/dradis_image/g, "");
  for (const word of [/dradis/i, /galactica/i, /battlestar/i, /colonial/i, /cylon/i, /viper/i, /raptor/i, /\bbsg\b/i, /pegasus/i, /caprica/i, /kobol/i, /adama|tigh\b|gaeta|roslin/i, /\bfrak/i, /action stations/i, /so say we/i, /firewall/i, /2004/]) {
    assert.ok(!word.test(page), "protected: " + word);
  }
  assert.ok(!Object.values(open().app.TIME).flat().includes(33) && !/\b33\b/.test(read("index.html")), "own interval between jumps");
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(page), "no outside addresses");
  assert.ok(!/src=["'][^"']*(refs|compare)\//.test(page), "no frames on the page");
}

console.log("bsg-dradis/test.js: all assertions passed");
