"use strict";
/* DOM-stub test for tron-mcp/app.js, same approach as wopr/test.js: no
   jsdom, the page has no build step. Covers what the visitor can do: open
   the session on the glass keyboard by pointer and by keyboard, talk, the
   small panel, the door, the terminal with its withdrawal and its
   intruder, the laser, navigation, the narrow layout
   and prefers-reduced-motion.
   Run: node tron-mcp/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

class El {
  constructor(tag) {
    Object.assign(this, { tagName: tag.toUpperCase(), children: [], attrs: {}, listeners: {}, hidden: false, disabled: false,
      value: "", className: "", clientWidth: 1200, html: "", _text: "" });
    this.style = { setProperty(k, v) { this[k] = v; } };
  }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._text = String(v); this.children = []; }
  get innerHTML() { return this.html; }
  set innerHTML(v) { this.html = String(v); this._text = this.html.replace(/<[^>]+>/g, ""); }
  appendChild(c) { this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  getContext() { return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: (image) => { this.image = image; } }; }
  focus() { this.focused = true; }
  fire(type, evt = {}) {
    if (this.disabled && type === "click") return;
    (this.listeners[type] || []).forEach((fn) => fn({ target: this, preventDefault() {}, stopPropagation() {}, ...evt }));
  }
}

/* One page per call, with its own clock. */
function open({ reduced = false, narrow = false } = {}) {
  const ids = new Map();
  const $ = (id) => { if (!ids.has(id)) ids.set(id, new El(/Input$/.test(id) ? "input" : "div")); return ids.get(id); };
  let now = 0, seq = 1, queue = [];
  const window = {
    listeners: {},
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    matchMedia: (q) => ({ matches: /reduced-motion/.test(q) ? reduced : narrow, addEventListener() {} }),
  };
  const context = vm.createContext({
    window, console,
    document: { body: new El("body"), getElementById: $, createElement: (t) => new El(t), createElementNS: (_, t) => new El(t) },
    setTimeout: (fn, ms) => { queue.push({ id: seq, at: now + ms, fn }); return seq++; },
    clearTimeout: (id) => { queue = queue.filter((t) => t.id !== id); },
  });
  for (const file of ["shapes.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, file), "utf8"), context, { filename: file });
  const page = {
    app: window.CUSTOS, $,
    press(key, target = new El("body")) { window.listeners.keydown.forEach((fn) => fn({ key, target, preventDefault() {} })); },
    type(text) { for (const c of text) page.press(c); },
    /* pointer on a shape of a screen; the shape must be drawn */
    tap(screen, name, value) {
      const svg = $(screen).children[0], art = svg.children.map((g) => g.innerHTML).join("");
      assert.ok(art.includes(`data-${name}="${value}"`), `${name} ${value} is on the ${screen}`);
      svg.fire("click", { target: { closest: () => ({ dataset: { [name]: value } }) } });
    },
    art: (screen) => $(screen).children[0].children.map((g) => g.innerHTML).join(""),
    button(parent, label) {
      const b = $(parent).children.find((c) => c.textContent.includes(label));
      assert.ok(b, `button ${label}`);
      b.fire("click");
    },
    request(line) { const i = $("s2Input"); i.value = line; i.fire("input"); i.fire("keydown", { key: "Enter" }); },
    pass(ms) {
      const end = now + ms;
      for (;;) {
        const next = queue.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
        if (!next) break;
        queue = queue.filter((t) => t !== next);
        now = next.at;
        next.fn();
      }
      now = end;
    },
    pending: () => queue.length,
  };
  return page;
}
const status = (p) => p.$(p.app.view + "Status").textContent;
function session(p) {
  p.type("custos"); p.press("Enter"); p.type("keystone"); p.press("Enter"); p.pass(10000);
  assert.strictEqual(p.app.s1.stage, "open");
}

/* ---- S1: the session opens on the glass, by pointer ---- */
{
  const p = open();
  assert.strictEqual(p.app.s1.view, "desk");
  assert.ok(p.$("s1Input").disabled, "nobody listens before the session");
  p.tap("s1Screen", "panel", "0");
  assert.strictEqual(p.app.s1.view, "keys");
  p.tap("s1Screen", "key", "enter");
  assert.strictEqual(p.app.s1.stage, "request", "an empty request opens nothing");
  for (const c of "CUSTOX") p.tap("s1Screen", "key", c);
  p.tap("s1Screen", "key", "back");
  p.tap("s1Screen", "key", "S");
  assert.strictEqual(p.app.glassLines().join("|"), "REQUEST: CUSTOS");
  p.tap("s1Screen", "key", "enter");
  assert.strictEqual(p.app.s1.stage, "password");
  for (const c of "KEYSTONE") p.tap("s1Screen", "key", c);
  p.tap("s1Screen", "key", "enter");
  assert.strictEqual(p.app.s1.stage, "open");
  assert.ok(!p.art("s1Screen").includes("data-key"), "the keyboard goes dark");
  assert.ok(!p.$("s1Input").disabled, "the voice field wakes up");
  p.pass(10000);
  assert.match(status(p), /^CUSTOS: GOOD EVENING/);
  assert.strictEqual(p.pending(), 0);
}

/* ---- S1: by keyboard, with mistakes ---- */
{
  const p = open();
  p.type("hello"); p.press("Enter");
  assert.strictEqual(p.app.s1.stage, "request");
  assert.strictEqual(p.app.s1.typed, "", "a wrong request is wiped");
  p.type("x".repeat(200));
  assert.ok(p.app.s1.typed.length <= 60, "the request has a limit");
  p.press("Delete");
  p.type("custos"); p.press("Enter");
  p.type("wrong"); p.press("Enter");
  assert.strictEqual(p.app.s1.stage, "password");
  assert.match(status(p), /Not that word/);
  p.type("keystonf"); p.press("Backspace"); p.type("e"); p.press("Enter");
  assert.strictEqual(p.app.s1.stage, "open");
}

/* ---- S1: «type it for me», and the visitor taking over ---- */
{
  const p = open();
  p.button("s1Topics", "Type the request");
  p.pass(900);
  p.press("z");
  const typed = p.app.s1.typed;
  p.pass(5000);
  assert.strictEqual(p.app.s1.typed, typed, "a key press stops the automatic typing");
  p.button("s1Topics", "Type the request");
  p.pass(15000);
  assert.strictEqual(p.app.s1.stage, "open");
}

/* ---- S1: conversation, at the pace of speech, pictures on the left ---- */
{
  const p = open();
  p.app.say("What do you want?");
  assert.strictEqual(p.app.s1.voice, null, "no answer without a session");
  session(p);
  p.$("s1Input").value = "What do you want?";
  p.$("s1Form").fire("submit");
  assert.strictEqual(p.app.s1.view, "voice");
  assert.strictEqual(p.app.s1.voice.pic, "flow");
  p.pass(1000);
  const early = p.app.s1.voice.count;
  assert.ok(early > 5 && early < 30, "letters arrive one by one");
  p.pass(20000);
  assert.strictEqual(p.app.s1.voice.pic, "squares", "the picture follows the sentences");
  assert.match(status(p), /ASK TWICE\.$/);
  assert.ok(!/data-key/.test(p.art("s1Screen")), "the red squares are a picture, not keys");
  for (const [words, id] of [["Who is Marlowe?", "marlowe"], ["where’s Reeve", "reeve"], ["the laser", "beam"], ["who are you", "who"],
    ["I could switch you off.", "off"], ["hello", "manners"], ["banana", "idle1"], ["banana", "idle2"]]) {
    p.app.say(words);
    assert.strictEqual(p.app.s1.voice.id, id, words);
  }
  p.app.say("   ");
  assert.strictEqual(p.app.s1.voice.id, "idle2", "silence is not a question");
  p.pass(20000);
  p.press("4");
  assert.strictEqual(p.app.s1.voice.id, "idle2");
  assert.strictEqual(p.app.s1.voice.count, 1, "«say again» starts over");
  p.press("Escape");
  assert.strictEqual(p.app.s1.view, "desk");
  assert.strictEqual(p.pending(), 0, "Esc silences it");
  p.tap("s1Screen", "panel", "1");
  assert.strictEqual(p.app.s1.view, "voice");
  p.app.say("Goodbye");
  p.pass(6000);
  assert.strictEqual(p.app.s1.stage, "rest");
  assert.ok(p.$("s1Input").disabled);
  assert.strictEqual(p.app.s1.view, "desk");
}

/* ---- S1: the door ---- */
for (const [key, tap, end] of [["l", null, "inside"], [null, "no", "sent"]]) {
  const p = open();
  session(p);
  p.press("Escape");
  p.tap("s1Screen", "panel", "2");
  assert.strictEqual(p.app.s1.view, "door");
  p.press("l");
  assert.strictEqual(p.app.s1.door, "coming", "no answer until he arrives");
  p.pass(4000);
  assert.strictEqual(p.app.s1.door, "waiting");
  if (key) p.press(key); else p.tap("s1Screen", "door", tap);
  assert.strictEqual(p.app.s1.door, end);
  p.pass(2500);
  assert.strictEqual(p.app.s1.voice.id, end, "CUSTOS comments on it");
}

/* ---- S2: requests ---- */
{
  const p = open();
  p.press("F2");
  assert.strictEqual(p.app.view, "s2");
  p.request("");
  assert.strictEqual(p.app.text2(), "REQUEST:");
  p.request("find lantern");
  assert.match(p.app.text2(), /LANTERN IS NOT AVAILABLE/);
  p.request("nonsense");
  assert.match(p.app.text2(), /NOT UNDERSTOOD/, "typing over a reply starts a new request");
  p.request("password heron");
  assert.match(p.app.text2(), /NO ACCESS CODE/);
  p.button("s2Requests", "HELP");
  p.pass(3000);
  assert.match(p.app.text2(), /KEPT BY CUSTOS/);
  p.request("release lantern");
  assert.match(p.app.text2(), /^[A-Z]+ \d+,\n\d\d:\d\d:\d\d [AP]M\nYOUR ACCESS IS WITHDRAWN[^]*\nNOTHING FOLLOWS$/);
  const shut = p.app.text2();
  p.$("s2Input").value = "x"; p.$("s2Input").fire("input");
  assert.strictEqual(p.app.text2(), shut, "a withdrawn terminal does not take letters");
  p.$("s2Input").fire("keydown", { key: "Enter" });
  assert.strictEqual(p.app.text2().trim(), "REQUEST:");
}

/* ---- S2: the old password wakes the laser ---- */
{
  const p = open();
  p.press("F2");
  p.request("access code 9");
  p.request("password wren");
  assert.match(p.app.text2(), /PASSWORD NOT KNOWN/);
  p.request("access code 9");
  p.request("password heron");
  p.pass(1500);
  assert.strictEqual(p.app.s2.mode, "busy");
  p.request("help");
  assert.strictEqual(p.app.s2.mode, "busy", "CUSTOS keeps the terminal");
  p.pass(15000);
  assert.strictEqual(p.app.view, "s3");
}

/* ---- S3: scan, lock, activate, and the way back ---- */
{
  const p = open();
  p.press("F3");
  const rows = () => (p.art("s3Screen").match(/class="seg/g) || []).length;
  const few = rows();
  p.press("a"); p.press("r");
  assert.strictEqual(p.app.s3.mode, "scan", "nothing fires before the lock");
  assert.ok(p.$("s3Fire").disabled);
  const x = p.app.s3.aim;
  p.press("ArrowRight");
  assert.ok(p.app.s3.aim > x, "the arrows aim");
  p.pass(3000);
  assert.strictEqual(rows(), 16, "two headings and seven rows on each side");
  assert.ok(few < 16, "the lists grow");
  p.press("l");
  p.press("a");
  assert.strictEqual(p.app.s3.mode, "lock", "ACTIVATE is not lit yet");
  p.pass(2000);
  assert.ok(p.app.s3.aim === 0, "the lock centres the target");
  p.tap("s3Screen", "fire", "1");
  p.pass(500);
  assert.ok(p.app.s3.cut > 0 && p.app.s3.cut < 1);
  p.pass(5000);
  assert.strictEqual(p.app.s3.mode, "gone");
  assert.strictEqual(p.app.s3.cut, 1);
  p.$("s3Run").fire("click");
  p.pass(5000);
  assert.strictEqual(p.app.s3.cut, 0, "the tape brings him back");
  p.press("s");
  assert.strictEqual(p.app.s3.mode, "scan");
}

/* ---- the chair really empties: blue pixels in the middle columns ---- */
{
  const p = open({ reduced: true });
  p.press("F3");
  const blue = () => { const d = p.$("s3Heat").image.data; let n = 0; for (let y = 30; y < 110; y++) for (let x = 85; x < 111; x++) if (d[(y * 196 + x) * 4 + 2] > 120) n++; return n; };
  p.press("l");
  assert.ok(blue() > 700);
  p.press("a");
  assert.ok(blue() < 60);
}

/* ---- narrow layout and reduced motion: everything at once, no timers ---- */
{
  const p = open({ reduced: true, narrow: true });
  assert.notStrictEqual(p.$("s1Screen").children[0].attrs.viewBox, "0 0 1920 864");
  p.button("s1Topics", "Type the request");
  assert.strictEqual(p.app.s1.stage, "open");
  p.app.say("what do you want");
  assert.match(status(p), /ASK TWICE\.$/);
  p.press("3");
  assert.strictEqual(p.app.s1.door, "waiting");
  p.press("F2");
  p.request("access code 9"); p.request("password heron");
  assert.strictEqual(p.app.view, "s3");
  p.press("l"); p.press("a");
  assert.strictEqual(p.app.s3.mode, "gone");
  assert.strictEqual(p.pending(), 0);
}

/* ---- homage: nothing of the film's names or closing phrase ---- */
{
  const sources = ["index.html", "app.js", "shapes.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("tron-mcp", "");
  assert.strictEqual(sources.match(/\bMCP\b|ENCOM|END OF LINE|MASTER CONTROL|DILLINGER|FLYNN/i), null);
}

console.log("tron-mcp/test.js: all assertions passed");
