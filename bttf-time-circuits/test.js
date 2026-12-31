"use strict";
/* DOM-stub test for bttf-time-circuits/app.js. Covers the trip: typing a date,
   setting it (the row goes dark and lights again, the month late), the climb to
   88, the jump and the three rows after it, by keyboard and pointer; bad dates,
   the panel off, the running present and reduced motion.
   Run: node bttf-time-circuits/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

function load({ reduced = false } = {}) {
  let now = 0, seq = 0;
  const jobs = new Map();                                   /* timers and animation frames */
  class El {
    constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.listeners = {}; this.dataset = {}; this.textContent = ""; this.width = 1; this.height = 1; }
    setAttribute(k, v) { assert.doesNotMatch(String(v), /NaN|undefined/, `${this.tag} ${k}`); this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    appendChild(c) { this.children.push(c); }
    addEventListener(t, fn) { this.listeners[t] = fn; }
    getBoundingClientRect() { return { width: 1080, height: 560 }; }
    getContext() { return ctx; }
    closest(sel) { return sel === "a, button" ? (this.tag === "button" ? this : null) : this.dataset.do ? this : null; }
  }
  const sweeps = [];
  const ctx = new Proxy({}, {
    get: (t, k) => k in t ? t[k] : /Gradient/.test(k) ? () => ({ addColorStop(at, c) { sweeps.push(c); } }) : () => {},
    set: (t, k, v) => { t[k] = v; return true; },
  });
  /* Only ids that the page really has. */
  const ids = new Map([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => [m[1], new El("div")]));
  const window = { listeners: {}, devicePixelRatio: 1, addEventListener(t, fn) { this.listeners[t] = fn; }, matchMedia: () => ({ matches: reduced, addEventListener() {} }) };
  const later = (fn, at) => { jobs.set(++seq, { fn, at }); return seq; };
  const RealDate = Date;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "app.js"), "utf8"), {
    window, console, performance: { now: () => now },
    document: { getElementById: (id) => ids.get(id) ?? null, createElementNS: (ns, tag) => new El(tag) },
    setTimeout: (fn, ms) => later(fn, now + ms), clearTimeout: (id) => jobs.delete(id),
    requestAnimationFrame: (fn) => later(fn, now + 1000 / 60), cancelAnimationFrame: (id) => jobs.delete(id),
    ResizeObserver: class { observe() {} },
    Date: class { constructor() { return new RealDate(2031, 11, 31, 23, 58, 20); } },
  }, { filename: "app.js" });
  const C = window.HOMECOMING;
  const wait = (ms) => {
    const until = now + ms;
    for (;;) {
      let next = null;
      for (const [id, j] of jobs) if (j.at <= until + 1e-9 && (!next || j.at < next.at)) next = { id, ...j };
      if (!next) break;
      jobs.delete(next.id); now = Math.max(now, next.at); next.fn(now);
    }
    now = until;
  };
  /* What the row shows, read from its lit strokes. */
  const chars = Object.entries({ 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "cdefg", 7: "abc", 8: "abcdefg", 9: "abcfg" });
  const order = "abcdefg";
  const row = (key) => {
    const svg = ids.get(C.ROWS[key].id), holes = svg.children.filter((c) => c.tag === "svg");
    const lit = (g) => g.children.filter((c) => c.tag === "path").map((c) => c.attrs.class === "seg on");
    const text = holes.map((h) => h.children.map((g) => {
      const on = lit(g);
      if (h.attrs.class === "month") return Object.entries(C.LETTERS).find(([, s]) => s.length === on.filter(Boolean).length && [...s].every((n) => on[C.strokes.indexOf(n)]))?.[0] ?? "?";
      const s = [...order].filter((n, i) => on[i]).join("");
      return chars.find(([, v]) => v === s)?.[0] ?? "?";
    }).join(""));
    const leds = svg.children.filter((c) => /^led/.test(c.attrs.class));
    return { text: text.join(" "), pm: leds[1].attrs.class === "led on", am: leds[0].attrs.class === "led on", level: C.ROWS[key].level.join("") };
  };
  return {
    C, ids, wait, row, sweeps,
    status: () => ids.get("status").textContent,
    label: (key) => ids.get(C.ROWS[key].id).attrs["aria-label"],
    press(key, target = new El("body"), extra = {}) { let stopped = false; window.listeners.keydown({ key, target, preventDefault() { stopped = true; }, ...extra }); return stopped; },
    type(text) { for (const n of text) this.press(n); },
    button: () => new El("button"),
    click(name, where = "deck") { const b = new El("button"); b.dataset.do = name; ids.get(where).listeners.click({ target: b }); },
  };
}
const F = 1001 / 24;                                        /* one film frame */

/* ---- power on: dark, then the figures, then the month ---- */
{
  const t = load();
  const levels = [];
  for (let i = 0; i < 12; i++) { levels.push(t.row("now").level); t.wait(F); }
  assert.strictEqual(levels.filter((l, i) => l !== levels[i - 1]).join(" "), "00 10 20 21 22");
  assert.ok([6, 7].includes(levels.indexOf("10")), "about six frames dark");
  assert.strictEqual(t.row("next").text, "APR 23 1616 05 40");
  assert.ok(t.row("next").pm && !t.row("next").am);
  assert.strictEqual(t.row("now").text, "DEC 31 2031 11 58", "the present starts on the visitor's clock");
  assert.strictEqual(t.row("left").text, "FEB 29 1972 11 05");
}

/* ---- the whole trip by keyboard ---- */
{
  const t = load();
  t.wait(1000);
  const sum = (ms) => Array.from({ length: 88 }, (_, v) => ms(v)).reduce((a, b) => a + b, 0);
  t.type("0612190715");
  assert.strictEqual(t.ids.get("typed").textContent, "06 12 1907 15 ··");
  t.press("Backspace"); t.type("530");
  assert.strictEqual(t.ids.get("typed").textContent, "06 12 1907 15 30");
  t.press("9");
  assert.strictEqual(t.C.S.typed.length, 12, "no more than twelve digits");
  assert.strictEqual(t.row("next").text, "APR 23 1616 05 40", "nothing changes until the date is set");
  assert.ok(t.press("Enter"));
  assert.match(t.ids.get("enterLight").attrs.class, /on/, "the fourth light answers");

  /* five dark frames, figures together, month one frame later; other rows stay lit */
  assert.strictEqual(t.row("next").level, "00");
  t.wait(5 * F - 1);
  assert.strictEqual(t.row("next").level, "00");
  assert.strictEqual(t.row("now").level + t.row("left").level, "2222");
  t.wait(F);
  assert.strictEqual(t.row("next").level, "10");
  assert.strictEqual(t.row("next").text, "JUN 12 1907 03 30");
  t.wait(F);
  assert.strictEqual(t.row("next").level, "20", "figures full, month dark");
  t.wait(F);
  assert.strictEqual(t.row("next").level, "21", "month dim");
  t.wait(F);
  assert.strictEqual(t.row("next").level, "22");
  assert.ok(t.row("next").pm);
  t.wait(400);
  assert.doesNotMatch(t.ids.get("enterLight").attrs.class, /on/);
  assert.match(t.status(), /12 June 1907, 3:30 PM/);

  /* the climb: every number once, 86 for 0.5 s and 87 for 0.4 s */
  t.press("ArrowUp");
  assert.strictEqual(t.ids.get("go").attrs["aria-pressed"], "true");
  t.wait(sum(t.C.climb) - 900 - 1);
  assert.strictEqual(t.C.S.speed, 85);
  t.wait(2); assert.strictEqual(t.C.S.speed, 86);
  t.wait(498); assert.strictEqual(t.C.S.speed, 86);
  t.wait(2); assert.strictEqual(t.C.S.speed, 87);
  t.wait(400); assert.strictEqual(t.C.S.speed, 88);
  assert.strictEqual(t.ids.get("speedBox").attrs["aria-label"], "Speed 88");
  assert.strictEqual(t.C.S.drive, "jump");
  assert.strictEqual(t.row("now").text.slice(0, 6), "DEC 31", "no change before the light");

  /* the jump cannot be stopped or changed */
  t.type("01012000"); t.press("Enter"); t.press("ArrowDown"); t.press("p");
  assert.strictEqual(t.C.S.next.y, 1907);
  assert.strictEqual(t.C.S.drive, "jump");
  assert.ok(t.C.S.power);
  t.wait(800);
  assert.ok(t.C.S.burst > .7, "the light covers the glass");
  const left = t.row("now").text;
  t.wait(140);
  assert.strictEqual(["next", "now", "left"].map((k) => t.row(k).level).join(), "00,00,00", "the three rows go dark");
  t.wait(10 * F);
  assert.strictEqual(t.row("next").text, "JUN 12 1907 03 30", "the destination stays");
  assert.strictEqual(t.row("now").text, "JUN 12 1907 03 30", "the present is the destination");
  assert.strictEqual(t.row("left").text, left, "the last row is the moment of departure");
  assert.ok(t.row("now").pm && t.row("left").pm);
  assert.strictEqual(["next", "now", "left"].map((k) => t.row(k).level).join(), "22,22,22");
  assert.match(t.status(), /You are in 12 June 1907.*You left 31 December 2031/);

  /* the fall: 87 to 83 at 0.27 s each, then to a stop */
  const seen = [];
  for (let i = 0; i < 100; i++) { if (seen.at(-1) !== t.C.S.speed) seen.push(t.C.S.speed); t.wait(20); }
  assert.strictEqual(seen.slice(0, 5).join(), "87,86,85,84,83");
  t.wait(6000);
  assert.strictEqual(t.C.S.speed + t.C.S.drive, "0still");
  assert.strictEqual(t.C.S.typed, "01012000", "digits typed during the jump are kept");

  /* the present goes on from the arrival, and there is a way back */
  t.wait(60000);
  assert.strictEqual(t.row("now").text, "JUN 12 1907 03 31");
  t.press("Escape"); t.type("123120312358"); t.press("Enter"); t.press("ArrowUp"); t.wait(30000);
  assert.strictEqual(t.C.S.now.y, 2031);
  assert.strictEqual(t.C.S.left.y, 1907);
}

/* ---- the same trip by pointer ---- */
{
  const t = load();
  t.wait(1000);
  for (const n of "02290000") t.click(n, "pad");
  t.click("enter", "pad");
  t.wait(500);
  assert.strictEqual(t.row("next").text, "FEB 29 0000 05 40", "year 0000, and the old hour stays");
  t.click("go"); t.wait(4000);
  assert.ok(t.C.S.speed > 30);
  t.click("go");
  assert.strictEqual(t.C.S.drive, "brake", "the same button lets go");
  t.wait(10000); t.click("go"); t.wait(20000);
  assert.strictEqual(t.C.S.now.y, 0);
}

/* ---- dates that do not exist ---- */
{
  const t = load();
  t.wait(1000);
  for (const [text, says] of [["", /eight digits/], ["0612", /eight digits/], ["0612190715", /eight digits/], ["13012000", /no month 13/], ["00012000", /no month 00/],
    ["02291900", /February 1900 has no day 29/], ["02302000", /no day 30/], ["04312000", /no day 31/], ["01002000", /no day 00/], ["010120002400", /no hour 24:00/], ["010120001260", /no hour 12:60/]]) {
    t.press("Escape"); t.type(text); t.press("Enter");
    assert.match(t.status(), says, text);
    assert.strictEqual(t.row("next").level, "22", `${text}: the row does not change`);
    assert.strictEqual(t.C.S.next.y, 1616);
  }
  t.press("Escape"); t.type("0612"); t.press("Enter");
  assert.strictEqual(t.C.S.typed, "0612", "a short date can be finished");
  const ok = (s) => t.C.read(s, { h: 0, min: 0 });
  assert.ok(!ok("02292000").error && !ok("123199992359").error && ok("010100000000").h === 0);
}

/* ---- twelve-hour clock, every month and every figure ---- */
{
  const t = load();
  t.wait(1000);
  t.C.MONTHS.forEach((name, i) => {
    t.type(String(i + 1).padStart(2, "0") + "01" + "7384" + (i % 2 ? "0006" : "1259")); t.press("Enter"); t.wait(500);
    assert.strictEqual(t.row("next").text, `${name} 01 7384 12 ${i % 2 ? "06" : "59"}`);
    assert.strictEqual(t.row("next").pm, i % 2 === 0);
  });
  assert.strictEqual(new Set(Object.values(t.C.LETTERS)).size, Object.keys(t.C.LETTERS).length, "no two letters look the same");
}

/* ---- the present runs over the end of an hour, a month, a year ---- */
{
  const t = load(), { minuteLater } = t.C, at = (y, m, d) => minuteLater({ y, m, d, h: 23, min: 59 });
  const is = (d, ...v) => assert.deepStrictEqual([d.y, d.m, d.d, d.h, d.min], v);
  is(at(2000, 2, 28), 2000, 2, 29, 0, 0); is(at(1900, 2, 28), 1900, 3, 1, 0, 0);
  is(at(1999, 12, 31), 2000, 1, 1, 0, 0); is(at(9999, 12, 31), 0, 1, 1, 0, 0);
  t.wait(40000 + 60000 + 10);                               /* it is 23:58:20 at the start */
  assert.strictEqual(t.row("now").text, "JAN 01 2032 12 00");
  assert.ok(t.row("now").am);
}

/* ---- panel off: no typing, no jump at 88 ---- */
{
  const t = load();
  t.wait(1000);
  t.press("p");
  assert.strictEqual(["next", "now", "left"].map((k) => t.row(k).level).join(), "00,00,00");
  assert.match(t.label("now"), /dark/);
  t.type("06121907"); t.press("Enter");
  assert.strictEqual(t.C.S.typed, "");
  assert.match(t.status(), /off/);
  t.press("ArrowUp"); t.wait(25000);
  assert.strictEqual(t.C.S.speed + t.C.S.drive, "88held");
  assert.strictEqual(t.C.S.now.y, 2031, "no jump");
  t.press("p"); t.wait(500); t.press("ArrowUp");
  assert.match(t.status(), /Brake first/);
  t.press("ArrowDown"); t.wait(15000);
  assert.strictEqual(t.C.S.speed, 0);
  t.press("ArrowUp"); t.wait(25000);
  assert.strictEqual(t.C.S.now.y, 1616);
}

/* ---- keys: buttons keep Enter, shortcuts of the browser pass, no auto-repeat ---- */
{
  const t = load();
  t.wait(1000);
  t.type("06121907");
  assert.strictEqual(t.press("Enter", t.button()), false);
  assert.strictEqual(t.C.S.next.y, 1616);
  assert.strictEqual(t.press("p", undefined, { ctrlKey: true }), false);
  assert.ok(t.C.S.power);
  t.press("1", undefined, { repeat: true });
  assert.strictEqual(t.C.S.typed.length, 8);
  assert.strictEqual(t.press("Tab"), false);
}

/* ---- reduced motion: the same trip without the flash ---- */
{
  const t = load({ reduced: true });
  t.wait(1000);
  t.type("06121907"); t.press("Enter"); t.press("ArrowUp"); t.sweeps.length = 0;
  t.wait(30000);
  assert.strictEqual(t.C.S.now.y, 1907);
  assert.ok(!t.sweeps.includes("#fff"), "no white burst on the glass");
  assert.match(fs.readFileSync(path.join(__dirname, "style.css"), "utf8"), /prefers-reduced-motion: reduce\) \{\s*\.led\.colon \{ animation: none/);
}

/* ---- homage: no name, label or date of the film in the interface ---- */
{
  const app = fs.readFileSync(path.join(__dirname, "app.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const page = html.replace(/<title>.*<\/title>/, "");
  for (const text of [app, page]) {
    assert.doesNotMatch(text, /back to the future|delorean|dmc|mcfly|\bdoc\b|\bmarty\b|flux|gigawatt|hill valley|destination time|present time|last time departed|set to 88/i);
    assert.doesNotMatch(text, /y: (1985|1955|2015|1885)\b/);
  }
}

console.log("bttf-time-circuits/test.js: all assertions passed");
