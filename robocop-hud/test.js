"use strict";
/* node robocop-hud/test.js — runs scenes.js and app.js against a small DOM stub.
   The canvas is a recorder: it keeps the lines drawn over the picture. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function boot({ calm = false, width = 1200 } = {}) {
  const els = new Map(), onWindow = {}, bad = [];
  const height = () => (width < 700 ? width * 1180 / 1080 : width * 1032 / 1920);
  function context(owner) {
    const state = { ops: [] };
    const num = (name, args) => { for (const a of args) if (typeof a === "number" && !Number.isFinite(a)) bad.push(name + "(" + args.join() + ")"); };
    return new Proxy(state, {
      get(o, k) {
        if (k in o) return o[k];
        if (/^create(Linear|Radial)Gradient$/.test(k)) return (...a) => { num(k, a); return { addColorStop() {} }; };
        if (k === "createPattern") return () => ({});
        if (k === "createImageData") return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
        return (...a) => { num(String(k), a); if (owner.id === "glass" && /^(moveTo|lineTo|strokeRect|drawImage)$/.test(k)) o.ops.push([k, ...a]); };
      },
      set(o, k, v) { if (typeof v === "number" && !Number.isFinite(v)) bad.push(k + "=" + v); o[k] = v; return true; },
    });
  }
  class El {
    constructor(id) { Object.assign(this, { id, attrs: {}, on: {}, innerHTML: "", textContent: "", hidden: false, className: "", width: 0, height: 0 }); }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    addEventListener(t, f) { (this.on[t] ||= []).push(f); }
    getContext() { return (this.ctx ||= context(this)); }
    toDataURL() { return "data:,"; }
    getBoundingClientRect() { return { left: 0, top: 0, width, height: height() }; }
    querySelector() { return null; }
    querySelectorAll() { return [...this.innerHTML.matchAll(/data-act="(\w+)"/g)].map((m) => ({ getAttribute: () => m[1], focus: () => { focused = m[1]; } })); }
  }
  let focused = null;
  const $ = (id) => { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); };
  const document = { getElementById: $, body: new El("body"), activeElement: null, createElement: (t) => new El(t) };
  const window = { devicePixelRatio: 1, matchMedia: () => ({ matches: calm, addEventListener() {} }), addEventListener: (t, f) => (onWindow[t] ||= []).push(f), requestAnimationFrame: () => 1 };
  const sandbox = vm.createContext({ window, document, console });
  for (const f of ["scenes.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, f), "utf8"), sandbox, { filename: f });
  const app = window.TINSTAR, glass = $("glass");
  return {
    $, app, st: app.st, bad, document, focused: () => focused,
    click: (id) => $(id).on.click.forEach((f) => f({ target: {} })),
    key: (key, act) => onWindow.keydown.forEach((f) => f({ key, preventDefault() {}, target: { closest: (s) => (act && s.includes("data-act") ? { getAttribute: () => act } : null) } })),
    act: (act) => $("tube").on.click.forEach((f) => f({ target: { closest: () => ({ getAttribute: () => act }) } })),
    pointer: (type, u, v) => glass.on[type].forEach((f) => f({ clientX: u * width, clientY: v * height() })),
    run: (s) => { for (let i = 0; i < Math.round(s * 24); i++) app.tick(1 / 24); },
    drawn: () => { glass.getContext().ops.length = 0; app.redraw(); return glass.getContext().ops.slice(); },
  };
}
let count = 0;
function test(name, fn) { fn(); count++; console.log("ok  " + name); }
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} is not near ${b}`);

test("tabs and F1-F3 show one screen and its own controls", () => {
  const t = boot();
  ["vision", "boot", "station"].forEach((v, i) => {
    t.key("F" + (i + 1)); assert.equal(t.st.view, v);
    for (const k of ["vision", "boot", "station"]) { assert.equal(t.$("bar-" + k).hidden, k !== v); assert.equal(t.$("tab-" + k).getAttribute("aria-selected"), String(k === v)); }
    assert.equal(t.$("view-station").hidden, v !== "station"); assert.equal(t.$("frame").hidden, v === "station");
  });
});

test("keys 1-8 and the buttons reach the same eight modes", () => {
  const t = boot();
  t.app.KEYS.forEach((m, i) => { t.key(String(i + 1)); assert.equal(t.st.mode, m); assert.equal(t.$("mode-" + m).getAttribute("aria-pressed"), "true"); t.run(1); });
  t.app.KEYS.forEach((m) => { t.click("mode-" + m); assert.equal(t.st.mode, m); });
  assert.deepEqual(t.bad, []);
});

test("targeting: the pen follows the pointer and the cross locks on it", () => {
  const t = boot(); t.run(1);
  t.pointer("pointermove", .75, .4); t.app.tick(1 / 24);
  assert.ok(Math.abs(t.st.aim.x - 1176) > 200, "the cross needs time to arrive");
  t.run(2.5); near(t.st.aim.x, .75 * 1568, 3, "x"); near(t.st.aim.y, .4 * 843, 3, "y");
  const flat = (ops) => ops.some((o, i) => o[0] === "moveTo" && o[1] === 38 && ops[i + 1][1] === 1865 && Math.abs(o[2] - .4 * 1032) < 4);
  assert.ok(flat(t.drawn()), "the level line crosses the glass from 38 to 1865 at the height of the pen");
  for (let i = 0; i < 4; i++) t.key("ArrowLeft"); t.run(2.5); near(t.st.aim.x, 1176 - 240, 3, "arrows");
  t.pointer("pointerdown", .5, .5); t.app.tick(1 / 24);
  assert.ok(t.drawn().some((o) => o[0] === "strokeRect"), "a click closes the box again");
  t.run(2); assert.ok(!t.drawn().some((o) => o[0] === "strokeRect"));
});

test("the upright breaks around the label only when it would cross it", () => {
  const t = boot(); const uprights = () => t.drawn().filter((o, i, a) => o[0] === "moveTo" && a[i + 1] && a[i + 1][0] === "lineTo" && o[1] === a[i + 1][1] && Math.abs(o[2] - a[i + 1][2]) > 80).length;
  t.pointer("pointermove", 521 / 1568, .5); t.run(3); assert.equal(uprights(), 2);
  t.pointer("pointermove", .7, .5); t.run(3); assert.equal(uprights(), 1);
});

test("voice: faces and arrows choose who speaks, space silences", () => {
  const t = boot(); t.key("2");
  t.pointer("pointerdown", .85, .5); assert.equal(t.st.speaker, "lead");
  t.key("ArrowLeft"); assert.equal(t.st.speaker, "tech");
  t.run(1); const loud = t.drawn().length; t.key(" "); assert.equal(t.st.speaker, ""); assert.ok(t.drawn().length < loud - 300, "the wave is gone");
});

test("playback shows what the visitor did, or a built-in recording", () => {
  const t = boot(); t.app.setMode("playback"); assert.equal(t.st.played.own, false);
  const u = boot(); u.pointer("pointermove", .9, .3); u.run(4); u.key("3");
  assert.equal(u.st.played.own, true); assert.equal(u.st.played.full, false);
  near(u.st.played.list.at(-1).pen.x, .9 * 1568, 4, "last recorded pen"); near(u.st.played.list[8].dt, 1, .001, "eight frames a second");
  u.run(9); assert.deepEqual(u.bad, []);
});

test("street: record, stop the man, and play it back on the whole glass", () => {
  const t = boot(); t.key("6"); t.key("Enter"); t.run(1); assert.ok(t.st.raised > .9, "hands up");
  t.key("7"); t.pointer("pointermove", 1, .5); t.run(3); t.key("Enter"); t.run(1);
  const n = t.st.street.length; assert.ok(n > 20); t.key("3");
  assert.equal(t.st.played.full, true); assert.equal(t.st.played.own, true); assert.equal(t.st.played.list.length, n);
  near(t.st.played.list.at(-1).cam.x, 75, 3, "the camera was recorded"); assert.ok(t.st.played.list.at(-1).surrender < .1);
  t.key("1"); t.run(1); t.key("3"); assert.equal(t.st.played.full, false, "back in the cage, the window returns");
});

test("counter reads mm:ss.ff with thirty counts a second", () => {
  const { stamp } = boot().app;
  assert.equal(stamp(0), "00:00.00"); assert.equal(stamp(29), "00:00.29"); assert.equal(stamp(30), "00:01.00"); assert.equal(stamp(42 * 1800 + 16 * 30 + 8), "42:16.08"); assert.equal(stamp(60 * 1800), "00:00.00");
});

test("arresting the officer of the company is refused by order 4", () => {
  const t = boot(); t.key("Enter"); assert.equal(t.st.mode, "targeting");
  t.key("8"); t.key("Enter"); assert.equal(t.st.mode, "refused"); assert.match(t.$("caption").textContent, /refused/i);
  t.run(4); t.key("Enter"); assert.equal(t.st.mode, "refused"); assert.deepEqual(t.bad, []);
});

test("the film sequence visits every mode once and stops; any key takes over", () => {
  const t = boot(), seen = []; t.click("run");
  for (let i = 0; i < 24 * 60 && t.st.run; i++) { if (seen.at(-1) !== t.st.mode) seen.push(t.st.mode); t.app.tick(1 / 24); }
  assert.deepEqual(seen, ["targeting", "voice", "playback", "orders", "order4", "arrest", "record", "playback", "violation", "refused"]); assert.equal(t.st.run, null);
  t.click("run"); t.run(1); t.key("4"); assert.equal(t.st.run, null); assert.equal(t.st.mode, "orders");
});

test("waking up runs to the long list and stays there", () => {
  const t = boot(); t.key("F2"); const names = [];
  for (let i = 0; i < 24 * 40; i++) { const n = t.app.STAGES[t.st.boot.stage].name; if (names.at(-1) !== n) names.push(n); t.app.tick(1 / 24); }
  assert.deepEqual(names, ["Dark", "Snow", "Dark", "Bars", "First sight", "Dark", "Blue", "Eyes open", "Flash", "Grid", "Lilac", "Short list", "Dark", "Long list"]);
  t.key("p"); assert.equal(t.st.boot.stage, 0); t.key(" "); t.run(3); assert.equal(t.st.boot.stage, 0, "paused"); t.key(" "); t.run(3); assert.ok(t.st.boot.stage > 0);
  t.key("ArrowRight"); const s = t.st.boot.stage; t.key("ArrowLeft"); assert.ok(t.st.boot.stage < s); assert.deepEqual(t.bad, []);
});

test("the grid opens up in steps", () => {
  const t = boot(); t.key("F2"); const at = (s) => { t.app.goStage(9, false); t.st.boot.t = s; return t.drawn().filter((o) => o[0] === "moveTo" && o[2] === 0).length; };
  assert.deepEqual([0, 2, 2.8, 3.5, 4.1, 4.5, 5, 5.3].map(at), [22, 18, 18, 15, 12, 10, 8, 4]);   /* counted on BR 0:45.5-0:50.6 */
});

test("station: sign on, search by photograph, match, file, friends, arrest sheet", () => {
  const t = boot(); t.key("F3"); const html = () => t.$("tube").innerHTML, say = () => t.$("caption").textContent;
  t.run(2); t.act("photo"); assert.equal(t.app.term.page, "entry"); assert.match(say(), /Sign on first/);
  t.key("4"); t.key("x"); t.key("2"); t.key("Backspace"); t.key("2"); t.key("9"); t.key("9"); assert.equal(t.app.term.code, "429"); assert.match(say(), /officer 429/);
  t.act("iris"); assert.match(say(), /Nothing to compare/);
  t.key("Enter", "photo"); assert.equal(t.app.term.page, "input"); t.run(4.2); assert.equal(t.app.term.page, "search"); assert.match(html(), /SEARCHING/);
  t.run(4.2); assert.equal(t.app.term.page, "match"); t.act("open"); assert.match(html(), /DRABEK, OTTO R\./);
  const names = []; for (let i = 0; i < 4; i++) { t.act("friends"); names.push(t.app.term.file); } assert.deepEqual(names, [1, 2, 3, 0]);
  t.act("rap"); assert.equal(t.app.term.page, "rap"); t.act("next"); assert.match(say(), /CARGO THEFT/); for (let i = 0; i < 4; i++) t.act("next"); assert.equal(t.app.term.row, 0);
  t.key("Escape"); assert.equal(t.app.term.page, "file"); t.click("termNext"); assert.equal(t.app.term.page, "entry");
});

test("station: the spike signs on, arrows move between the lines", () => {
  const t = boot(); t.key("F3"); t.click("termNext"); assert.equal(t.app.term.code, "071");
  t.key("ArrowDown"); assert.equal(t.focused(), "alias"); t.key("ArrowDown", "alias"); assert.equal(t.focused(), "prints"); t.key("ArrowRight", "prints"); assert.equal(t.focused(), "photo"); t.key("ArrowUp", "alias"); assert.equal(t.focused(), "height");
});

test("reduced motion: nothing moves alone, everything is still reachable", () => {
  const t = boot({ calm: true }); t.pointer("pointermove", .7, .5); near(t.st.aim.x, .7 * 1568, 1, "the cross jumps");
  assert.ok(!t.drawn().some((o) => o[0] === "strokeRect"), "no closing box");
  t.key("3"); t.key("3"); assert.equal(t.st.playAt, 1, "playback goes one second per press");
  t.key("F2"); const s = t.st.boot.stage; t.run(5); assert.equal(t.st.boot.stage, s); let n = 0; while (t.app.STAGES[t.st.boot.stage].name !== "Long list" && n++ < 20) t.key("ArrowRight"); assert.ok(n < 12);
  t.key("F3"); t.click("termNext"); t.act("photo"); t.run(9); assert.equal(t.app.term.page, "input"); t.click("termNext"); t.click("termNext"); assert.equal(t.app.term.page, "match");
});

test("360 px: portrait glass, every sign fits", () => {
  const t = boot({ width: 360 }); assert.equal(t.$("glass").height, Math.round(360 * 1180 / 1080));
  const k = .84; for (const s of ["STANDING ORDERS", "VOICE/STRESS", "CODE VIOLATION", "ARREST MODE"]) assert.ok(50 + t.app.width(s, t.app.HUD) * k < 1040, s);
  for (const s of ["STAND BY THE PEOPLE", "SHELTER THE HARMLESS", "KEEP THE PEACE"]) assert.ok(128 + (t.app.width(s, t.app.HUD) + 40) * k < 1080, s);
  t.app.KEYS.forEach((m, i) => { t.key(String(i + 1)); t.run(1.5); }); assert.deepEqual(t.bad, []);
});

test("own words, no network, no film stills", () => {
  const src = ["index.html", "app.js", "scenes.js", "style.css"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n");
  assert.doesNotMatch(src, /PRIME DIRECTIVE|PUBLIC TRUST|PROTECT THE INNOCENT|UPHOLD THE LAW|CLASSIFIED|BODDICKER|COMMAND\.COM|DETROIT/i);
  assert.doesNotMatch(src, /(https?:)?\/\/[a-z0-9-]+\.[a-z]{2,}|fetch\(|XMLHttp|@import|url\(["']?[^#"']/);
  for (const m of src.matchAll(/(?:src|href)="([^"$]+)"/g)) assert.match(m[1], /^(data:,|style\.css|scenes\.js|app\.js|\.\.\/|\.\.\/site\/bar\.css|\.\.\/docs\/robocop-hud\.html)$/);
});

console.log(`robocop-hud/test.js: ${count} tests passed`);
