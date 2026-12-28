"use strict";
/* node pip-boy/test.js — runs app.js against a small DOM stub. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

/* ---------- stub ---------- */
function boot({ calm = true } = {}) {
  const els = new Map(), onWindow = {}, onDocument = {}, timers = [], tones = [];
  class El {
    constructor(id) { this.id = id; this.attrs = {}; this.innerHTML = ""; this.textContent = ""; this.hidden = false; this.className = ""; this.dataset = {}; this.scrollTop = 0; this.style = { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } }; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  }
  const $ = (id) => { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); };
  const node = () => ({ connect() {}, frequency: {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, start() {}, stop() {} });
  const window = {
    matchMedia: () => ({ matches: calm }), addEventListener: (t, f) => (onWindow[t] ||= []).push(f),
    AudioContext: class { constructor() { this.currentTime = 0; } createOscillator() { const n = node(); tones.push(n); return n; } createGain() { return node(); } },
  };
  const document = { getElementById: $, activeElement: null, querySelector: () => null, addEventListener: (t, f) => (onDocument[t] ||= []).push(f) };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "app.js"), "utf8"), {
    window, document, console, requestAnimationFrame: () => 1, setTimeout: (f) => timers.push(f), clearTimeout() { timers.length = 0; },
  }, { filename: "app.js" });
  const at = (act) => ({ closest: (s) => (s === "[data-act]" && act ? { getAttribute: () => act } : s === "#stage" ? {} : null) });
  const app = window.BRASSARD, html = () => ["head", "subrow", "body", "foot"].map((i) => $(i).innerHTML).join("\n");
  return {
    $, app, S: app.S, html, tones, timers,
    text: () => html().replace(/<[^>]+>/g, "|").replace(/&nbsp;/g, " "),
    press: (act) => onDocument.click.forEach((f) => f({ target: at(act) })),
    offers: (act) => (html() + $("ctl").innerHTML).includes(`data-act="${act}"`),
    key: (...keys) => keys.forEach((key) => onWindow.keydown.forEach((f) => f({ key, preventDefault() {}, target: { closest: () => null } }))),
    keyOnButton: (key) => onWindow.keydown.forEach((f) => f({ key, preventDefault() {}, target: { closest: () => ({}) } })),
    selected: () => (html().match(/aria-selected="true"[^>]*data-act="row:\d+">(?:<i class="eq"><\/i>)?<span>([^<]*)/) || [])[1],
  };
}
let count = 0;
function test(name, fn) { fn(); count++; console.log("ok  " + name); }
/* every screen that opens, as [model, tab, sub] */
function each(t, fn) {
  for (const m of ["A", "B"]) {
    t.press("model:" + m);
    for (const [tab, subs] of Object.entries(t.app.TABS[m])) {
      t.press("tab:" + tab);
      for (const s of subs.length ? subs : [null]) { if (m === "A" && t.app.UNSEEN[s]) continue; if (s) t.press("sub:" + s); fn(m, tab, s); }
    }
  }
}

/* ---------- navigation ---------- */
test("model 15 opens its five tabs from keys, glass and case", () => {
  const t = boot();
  ["STAT", "INV", "DATA", "MAP", "RADIO"].forEach((tab, i) => {
    t.key(String(i + 1));
    assert.equal(t.S.tab.B, tab);
    assert.match(t.$("head").innerHTML, new RegExp(`id="tab-${tab}"[^>]*aria-selected="true"`));
    assert.equal(t.$("head").innerHTML.match(/aria-selected="true"/g).length, 1);
  });
  t.press("tab:DATA");
  assert.equal(t.S.tab.B, "DATA");
  assert.match(t.$("ctl").innerHTML, /data-act="tab:DATA"[^>]*aria-pressed="true"/);
});
test("model 7 has three lit buttons, and its map lives under DATA", () => {
  const t = boot();
  t.press("model:A");
  assert.equal(Object.keys(t.app.TABS.A).join(), "STATS,ITEMS,DATA");
  t.key("3");
  t.press("sub:World Map");
  assert.match(t.html(), /id="chart"/);
  t.key("5");
  assert.equal(t.S.tab.A, "DATA");
});
test("arrows walk the sub-tabs and stop at both ends", () => {
  const t = boot();
  t.key("2", "ArrowLeft");
  assert.equal(t.S.sub.INV, "WEAPONS");
  for (let i = 0; i < 9; i++) t.key("ArrowRight");
  assert.equal(t.S.sub.INV, "AMMO");
});
test("tabs that no frame shows stay shut and say why; the knob jumps over them", () => {
  const t = boot();
  t.press("model:A");
  for (const [tab, sub, key] of [["STATS", "Knacks", "STATS"], ["DATA", "Quests", "DATA_A"], ["DATA", "Radio", "DATA_A"]]) {
    t.press("tab:" + tab);
    const was = t.S.sub[key];
    t.press("sub:" + sub);
    assert.equal(t.S.sub[key], was);
    assert.match(t.$("note").textContent, new RegExp(sub + ".*not built"));
  }
  t.press("tab:STATS"); t.press("sub:Skills"); t.press("step:1");
  assert.equal(t.S.sub.STATS, "General");
  t.press("sub:Status"); t.press("row:2");
  assert.equal(t.app.sel(), 0);
});

/* ---------- lists ---------- */
test("a list keeps its selection inside its bounds and redraws the detail", () => {
  const t = boot();
  t.press("sub:APTITUDE");
  t.key("ArrowUp");
  assert.equal(t.selected(), "Grip");
  t.key("ArrowDown");
  assert.equal(t.selected(), "Sight");
  assert.match(t.text(), /Sight is what you notice/);
  for (let i = 0; i < 20; i++) t.key("ArrowDown");
  assert.equal(t.selected(), "Fortune");
  t.press("row:2");
  assert.equal(t.selected(), "Lungs");
});
test("ranks go from one to three stars and no further", () => {
  const t = boot();
  t.press("sub:KNACKS");
  assert.match(t.html(), /Rank 1 of 3/);
  for (let i = 0; i < 5; i++) t.press("rank:1");
  assert.match(t.html(), /Rank 3 of 3/);
  assert.match(t.html(), /data-act="rank:1" aria-disabled="true"/);
  for (let i = 0; i < 5; i++) t.press("rank:-1");
  assert.match(t.html(), /Rank 1 of 3/);
});

/* ---------- inventory ---------- */
test("one weapon at a time; apparel swaps only within its slot", () => {
  const t = boot(), on = (c) => t.S.inv[c].filter((i) => i.eq).map((i) => i.n).join();
  t.key("2", "ArrowDown", "Enter");
  assert.equal(on("WEAPONS"), "Boat Hook");
  assert.match(t.$("foot").innerHTML, /22/);
  t.key("Enter");
  assert.equal(on("WEAPONS"), "");
  t.press("sub:APPAREL");
  t.press("row:5"); t.press("row:5");
  assert.equal(on("APPAREL"), "Canvas Suit,Lead Boots,Wool Cap");
});
test("comparison signs: more damage is better, more weight is worse", () => {
  const t = boot();
  t.key("2", "ArrowDown", "ArrowDown");
  const cell = (n) => t.html().match(new RegExp(`${n}</span><b>.*?</b>(<em>[^<]*</em>)?`))[1];
  assert.equal(cell("Damage"), "<em>+++</em>");
  assert.equal(cell("Weight"), "<em>–––</em>");
});
test("a bandage heals up to the maximum and is then refused", () => {
  const t = boot();
  assert.equal(t.S.hp, 96);
  t.press("quick:Bandage");
  assert.equal(t.S.hp, 120);
  assert.match(t.html(), /BANDAGE \(2\)/);
  assert.match(t.html(), /data-act="quick:Bandage" aria-disabled="true"/);
  t.press("quick:Bandage");
  assert.match(t.html(), /BANDAGE \(2\)/);
  t.press("quick:Purge Salts"); t.press("quick:Purge Salts");
  assert.equal(t.S.tox, 0);
  t.press("quick:Purge Salts");
  assert.match(t.html(), /SALTS \(0\)/);
});
test("dropping the last of a kind removes it, moves the selection and the weight", () => {
  const t = boot(), kg = t.app.carried();
  t.key("2");
  for (let i = 0; i < 2; i++) t.key("ArrowDown");
  t.key("d");
  assert.ok(!t.S.inv.WEAPONS.some((i) => i.n === "Deck Gun"));
  assert.ok(t.app.carried() < kg - 27);
  while (t.S.inv.WEAPONS.length) t.key("d");
  t.key("d", "Enter", "f", "s", "ArrowDown");
  assert.equal(t.app.sel(), 0);
  assert.doesNotMatch(t.html(), /undefined|NaN/);
});
test("sorting keeps the same item selected; components count the junk", () => {
  const t = boot();
  t.key("2", "ArrowDown", "ArrowDown", "s");
  assert.equal(t.selected(), "Deck Gun");
  assert.equal(t.S.inv.WEAPONS[0].v, 512);
  t.press("sub:JUNK"); t.press("parts");
  assert.match(t.text(), /Steel \(7\)/);
  t.key("d");
  assert.match(t.text(), /Steel \(7\)/);
  t.press("parts");
  assert.match(t.text(), /Engine Gear/);
});
test("both models carry the same things", () => {
  const t = boot();
  t.key("2", "d");
  t.press("model:A"); t.key("2");
  assert.doesNotMatch(t.text(), /Flare Pistol/);
});

/* ---------- data, map, radio ---------- */
test("a note is marked as read when it is opened, and the filter hides it", () => {
  const t = boot();
  t.press("model:A"); t.key("3");
  t.press("row:1");
  assert.match(t.text(), /Four turns left/);
  t.press("unread");
  assert.doesNotMatch(t.text(), /Customs House Door Code/);
  t.press("unread");
  assert.match(t.text(), /Customs House Door Code/);
});
test("a quest shows its place on the map; Enter travels there", () => {
  const t = boot();
  t.key("3", "ArrowDown", "ArrowDown");
  t.press("onmap");
  assert.equal(t.S.tab.B, "MAP");
  const p = t.app.PLACES[t.S.map.near];
  assert.equal(p[0], "Gull Rock");
  t.key("Enter");
  assert.deepEqual([...t.S.map.me], [p[1], p[2]]);
});
test("the map pans and zooms within limits, and every place stands on land", () => {
  const t = boot();
  t.key("4");
  const x = t.S.map.x;
  t.key("ArrowRight");
  assert.ok(t.S.map.x > x);
  for (let i = 0; i < 60; i++) t.key("ArrowRight", "ArrowDown", "+");
  assert.ok(t.S.map.x <= 2100 && t.S.map.y <= 1700 && t.S.map.z <= 2.4);
  for (let i = 0; i < 60; i++) t.key("-");
  assert.ok(t.S.map.z >= .55);
  t.key("l");
  assert.match(t.$("foot").innerHTML, /WORLD MAP/);
  for (const [n, px, py] of t.app.PLACES) assert.ok(t.app.height(px, py) > 0, n);
});
test("model 7's bracket reaches every place with the arrows", () => {
  const t = boot(), seen = new Set();
  t.press("model:A"); t.key("3"); t.press("sub:World Map");
  for (let i = 0; i < 40; i++) t.key("ArrowLeft", "ArrowUp");
  for (let j = 0; j < 26; j++) { for (let i = 0; i < 36; i++) { t.key(j % 2 ? "ArrowLeft" : "ArrowRight"); seen.add(t.S.map.near); } t.key("ArrowDown"); }
  assert.equal(seen.size, t.app.PLACES.length);
});
test("a station tunes in and out; nothing sounds until the sound is on", () => {
  const t = boot();
  t.key("5", "Enter");
  assert.equal(t.S.tuned, 0);
  assert.equal(t.tones.length, 0);
  t.press("sound");
  const n = t.tones.length;
  assert.ok(n > 0);
  t.timers.shift()();
  assert.ok(t.tones.length > n);
  t.key("Enter");
  assert.equal(t.S.tuned, -1);
  assert.equal(t.timers.length, 0);
  for (const want of [0, 1, -1, 0]) { t.press("tune:1"); assert.equal(t.S.tuned, want); }
  t.press("tune:-1");
  assert.equal(t.S.tuned, -1);
});

/* ---------- start, motion, colour ---------- */
test("it starts like the game, any key skips it, and it ends on STATUS", () => {
  const t = boot({ calm: false });
  assert.match(t.html(), /boot stream/);
  for (let s = 0; s < 6.8; s += .1) t.app.tick(.1);
  assert.match(t.html(), /BRASSARD\(R\)/);
  t.key("3");
  assert.equal(t.S.boot, null);
  assert.equal(t.S.tab.B, "STAT");
  t.press("restart");
  assert.equal(t.S.boot, 0);
  for (let s = 0; s < t.app.FIN + .2; s += .1) t.app.tick(.1);
  assert.equal(t.S.boot, null);
  assert.match(t.html(), /id="walker"/);
});
test("with reduced motion there is no start sequence, not even on restart", () => {
  const t = boot();
  assert.equal(t.S.boot, null);
  t.key("4", "r");
  assert.equal(t.S.boot, null);
  assert.equal(t.S.tab.B, "STAT");
});
test("the screen has four colours, as Fallout 3 does", () => {
  const t = boot();
  t.press("theme:amber");
  assert.equal(t.$("dev").style["--p"], "238 171 68");
  t.key("c", "c", "c");
  assert.equal(t.S.theme, "green");
  assert.equal(t.$("dev").style["--p"], undefined);
});
test("Enter on a focused button is left to the button", () => {
  const t = boot();
  t.key("2", "ArrowDown");
  t.keyOnButton("Enter");
  assert.equal(t.S.inv.WEAPONS[0].eq, true);
});

/* ---------- homage ---------- */
test("every screen draws clean, and no name of the games reaches it", () => {
  const t = boot(); let n = 0;
  each(t, (m, tab, sub) => {
    n++;
    const all = t.html() + t.$("case").innerHTML + t.$("ctl").innerHTML;
    assert.doesNotMatch(all, /undefined|NaN|Infinity|\[object/, `${m} ${tab} ${sub}`);
    assert.doesNotMatch(all, /pip-?boy|pip-os|vault|robco|s\.p\.e\.c\.i\.a\.l|>special<|stimpak|radaway|rad-x|fallout|nuka|wasteland/i, `${m} ${tab} ${sub}`);
  });
  assert.equal(n, 27); // 12 on model 7, 15 on model 15
  for (const p of Object.keys(t.app.POSES)) assert.doesNotMatch(t.app.diver(p), /NaN|undefined/);
});
test("the page asks the network for nothing", () => {
  const css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8"), html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8"), js = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
  assert.doesNotMatch(css + html + js, /(?:src|href)=["']?https?:|url\(\s*["']?https?:|@import|fetch\(/);
});
console.log(`pip-boy/test.js: ${count} tests passed`);
