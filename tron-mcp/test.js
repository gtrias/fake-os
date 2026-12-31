"use strict";
/* DOM-stub test for tron-mcp/app.js, same approach as wopr/test.js: no
   jsdom, the page has no build step. Covers what the visitor can do: open
   the session on the glass keyboard by pointer and by keyboard, talk, the
   small panel, the door, the terminal with its withdrawal and its
   intruder, the laser, navigation, the narrow layout
   and prefers-reduced-motion. Then one headless Chrome with real keys.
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
    app: window.TURNKEY, $,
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
  p.type("turnkey"); p.press("Enter"); p.type("keystone"); p.press("Enter"); p.pass(10000);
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
  for (const c of "TURNKEX") p.tap("s1Screen", "key", c);
  p.tap("s1Screen", "key", "back");
  p.tap("s1Screen", "key", "Y");
  assert.strictEqual(p.app.glassLines().join("|"), "REQUEST: TURNKEY");
  p.tap("s1Screen", "key", "enter");
  assert.strictEqual(p.app.s1.stage, "password");
  for (const c of "KEYSTONE") p.tap("s1Screen", "key", c);
  p.tap("s1Screen", "key", "enter");
  assert.strictEqual(p.app.s1.stage, "open");
  assert.ok(!p.art("s1Screen").includes("data-key"), "the keyboard goes dark");
  assert.ok(!p.$("s1Input").disabled, "the voice field wakes up");
  p.pass(10000);
  assert.match(status(p), /^TURNKEY: GOOD EVENING/);
  assert.strictEqual(p.pending(), 0);
}

/* ---- S1: by keyboard, with mistakes ---- */
{
  const p = open();
  p.type("hello"); p.press("Enter");
  assert.strictEqual(p.app.s1.stage, "request");
  assert.strictEqual(p.app.s1.typed, "", "a wrong request is wiped");
  p.type("x".repeat(80));
  assert.ok(p.app.s1.typed.length <= 60, "the request has a limit");
  p.press("Delete");
  p.type("turnkey"); p.press("Enter");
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
  assert.strictEqual(p.app.s1.voice.id, end, "TURNKEY comments on it");
}

/* ---- S2: requests ---- */
{
  const p = open(), field = p.$("s2Input"), text = () => p.app.text2();
  p.press("F2");
  assert.strictEqual(p.app.view, "s2");
  p.request("");
  assert.strictEqual(text(), "REQUEST:");
  assert.match(status(p), /Nothing typed/, "an empty Enter is answered too");
  p.request("find lantern");
  assert.strictEqual(text(), "REQUEST:\nFIND LANTERN", "the request stays for a moment");
  assert.deepStrictEqual([...p.app.s2.cursor], [3, 9], "the block drops two lines, as in the clip");
  p.pass(500);
  assert.strictEqual(text(), "", "then the glass is dark");
  p.pass(500);
  assert.strictEqual(text(), "ADDRESS HAS NO TENANT...", "the first line comes whole");
  p.pass(1000);
  assert.match(text(), /LANTERN IS NOT AVAILABLE/);
  p.request("nonsense"); p.pass(3000);
  assert.match(text(), /NOT UNDERSTOOD/, "typing over a reply starts a new request");
  p.request("password heron"); p.pass(3000);
  assert.match(text(), /NO ACCESS CODE/);
  p.request("status"); p.pass(600);
  field.value = "h"; field.fire("input");
  p.pass(3000);
  assert.strictEqual(text(), "REQUEST:\nH", "a letter during the answer starts a new request");
  p.button("s2Requests", "HELP");
  p.pass(400);
  field.value = "HX"; field.fire("input");
  p.pass(5000);
  assert.strictEqual(text(), "REQUEST:\nHX", "the visitor takes over from a button");
  p.button("s2Requests", "HELP");
  p.pass(5000);
  assert.match(text(), /KEPT BY TURNKEY/);
  p.request("release lantern"); p.pass(5000);
  assert.match(text(), /^[A-Z]+ \d+,\n\d\d:\d\d:\d\d [AP]M\nYOUR ACCESS IS WITHDRAWN[^]*\nNOTHING FOLLOWS$/);
  const shut = text();
  field.value = "x"; field.fire("input");
  assert.strictEqual(text(), shut, "a withdrawn terminal does not take letters");
  assert.match(status(p), /Enter starts a new session/);
  field.fire("keydown", { key: "Enter" });
  assert.strictEqual(text().trim(), "REQUEST:");
}

/* ---- S2: every line fits on the forty columns of the grid ---- */
{
  const p = open({ reduced: true });
  p.press("F2");
  for (const line of ["help", "status", "find lantern", "release lantern", "nonsense", "password x"]) {
    p.request(line);
    for (const r of p.app.s2.rows) assert.ok(r.col + r.text.length <= 40, r.text);
  }
}

/* ---- S2: the old password wakes the laser ---- */
{
  const p = open();
  p.press("F2");
  p.request("access code 9");
  assert.strictEqual(p.app.text2().trim(), "REQUEST:\nACCESS CODE 9");
  p.request("password wren"); p.pass(3000);
  assert.match(p.app.text2(), /PASSWORD NOT KNOWN/);
  p.request("access code 9");
  p.request("password heron");
  p.pass(1800);
  assert.strictEqual(p.app.text2(), "THAT PASSWORD IS SIX YEARS OLD");
  p.request("help");
  assert.strictEqual(p.app.s2.mode, "taken", "TURNKEY keeps the terminal");
  assert.match(status(p), /keys do nothing/);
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

/* ---- a real browser: focus, narrow window, console, time to answer a key ---- */
async function browser() {
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  const CODES = { Enter: 13, Tab: 9, Escape: 27, F1: 112, F2: 113, F3: 114, ArrowRight: 39 };
  await withChrome(async ({ send, run, open, problems }) => {
    let slowest = 0;
    const key = async (k) => {
      const event = { key: k, code: k, windowsVirtualKeyCode: CODES[k] ?? k.toUpperCase().charCodeAt(0) }, t = Date.now();
      await send("Input.dispatchKeyEvent", { type: "keyDown", ...event, text: k === "Enter" ? "\r" : CODES[k] ? undefined : k });
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...event });
      await run("new Promise((r) => requestAnimationFrame(() => r(1)))");
      slowest = Math.max(slowest, Date.now() - t);
      assert.ok(await run("document.activeElement !== document.body"), `focus after ${k}`);
    };
    const type = async (text) => { for (const c of text) await key(c); };
    const until = async (condition, what) => {
      for (let i = 0; i < 200; i++) {
        assert.ok(await run("document.activeElement !== document.body"), `focus while waiting: ${what}`);
        if (await run(condition)) return;
        await sleep(50);
      }
      assert.fail(what);
    };
    const load = async (width) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height: 740, deviceScaleFactor: 1, mobile: width === 360 });
      await open("/tron-mcp/");
    };
    /* the wide window with reduced motion: large animations cost most of the time */
    for (const width of [1100, 360]) {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: width === 360 ? "no-preference" : "reduce" }] });
      const fits = async (what) => assert.ok(await run("document.documentElement.scrollWidth <= innerWidth"), `${what} fits in ${width} px`);
      await load(width);
      await key("Tab");
      assert.ok(await run("document.querySelector('main').contains(document.activeElement)"), "the first Tab stays in the tribute");
      await key("Enter");
      assert.strictEqual(await run("TURNKEY.s1.stage"), "request", "and Enter acts there");
      await type("turnkey"); await key("Enter"); await type("keystone"); await key("Enter");
      assert.strictEqual(await run("TURNKEY.s1.stage"), "open");
      await fits("the desk");
      await key("Escape");
      await until("document.activeElement.id === 's1Screen'", "back at the desk");
      await key("3");
      await until("TURNKEY.s1.door === 'waiting'", "a visitor");
      await fits("the door");
      await run("document.querySelector('[data-door=no]').focus()");
      await key("Enter");
      await key("F2");
      await type("find lantern"); await key("Enter");
      await until("/NOT AVAILABLE/.test(document.getElementById('s2Status').textContent)", "an answer");
      await fits("the terminal");
      await key("F3");
      await key("ArrowRight");
      await run("document.getElementById('s3Lock').focus()");
      await key("Enter");
      await until("TURNKEY.s3.lock === 3", "the lock");
      await run("document.querySelector('[data-fire]').focus()");
      await key("Enter");
      if (width !== 360) await until("TURNKEY.s3.mode === 'gone'", "the empty chair"); /* the slow way costs too much time */
      await fits("the laser");
    }
    await load(1100);
    await key("Enter");
    assert.strictEqual(await run("TURNKEY.s1.stage"), "request", "Enter alone starts it too");
    assert.ok(slowest < 500, `slowest key: ${slowest} ms`);
    assert.deepStrictEqual(problems, []);
    console.log(`slowest key ${slowest} ms`);
  });
}

browser().then(() => console.log("tron-mcp/test.js: all assertions passed"), (e) => { console.error(e); process.exitCode = 1; });
