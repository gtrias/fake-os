"use strict";
/* DOM-stub test for hypnospace-hypnos, same approach as wopr/test.js: no jsdom,
   the page has no build step. Covers the way through (letter, links, words,
   lamp, check, pay, shop, installer), wrong reports, the flock and its three
   ways out, themes, keyboard, pointer, touch, 360 px, reduced motion, sound off
   by default, the measures taken from the frames, and that no protected name
   reaches the interface.
   Run: node hypnospace-hypnos/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const HTML = read("index.html"), CODE = ["letters.js", "pictures.js", "pages.js", "app.js"];

function open({ width = 1920, height = 1140, reduced = false } = {}) {
  const ids = new Map(), listeners = {};
  let audio = 0, frames = [];
  class El {
    constructor(tag) { Object.assign(this, { tagName: tag, attrs: {}, on: {}, kids: [], parent: null, hidden: false, value: "", textContent: "", style: {}, classList: { toggle() {} } }); }
    setAttribute(k, v) { this.attrs[k] = v; }
    addEventListener(t, f) { (this.on[t] ??= []).push(f); }
    fire(t, more = {}) { for (const f of this.on[t] || []) f({ target: this, preventDefault() { this.prevented = true; }, ...more }); }
    get firstChild() { return this.kids[0] || null; }
    get nextSibling() { return this.parent.kids[this.parent.kids.indexOf(this) + 1] || null; }
    insertBefore(n, ref) { if (n.parent) n.parent.kids.splice(n.parent.kids.indexOf(n), 1); this.kids.splice(ref ? this.kids.indexOf(ref) : this.kids.length, 0, n); n.parent = this; }
    remove() { this.parent.kids.splice(this.parent.kids.indexOf(this), 1); if (document.activeElement === this) document.activeElement = document.body; }
    contains(n) { return n === this || this.kids.some((k) => k.contains(n)); }
    focus() { const old = document.activeElement; if (old === this) return; document.activeElement = this; old.fire?.("blur"); this.fire("focus"); }
    getBoundingClientRect() { return { left: 0, top: 0, width: parseInt(this.style.width), height: parseInt(this.style.height) }; }
    getContext() { return { putImageData() {} }; }
  }
  const document = { documentElement: { clientWidth: width }, body: new El("BODY"), createElement: (t) => new El(t.toUpperCase()) };
  document.activeElement = document.body;
  document.getElementById = (id) => { assert.ok(HTML.includes(`id="${id}"`), "no element with id " + id); if (!ids.has(id)) ids.set(id, new El("DIV")); return ids.get(id); };
  const $ = document.getElementById;
  const window = {
    innerHeight: height, location: {}, addEventListener(t, f) { (listeners[t] ??= []).push(f); }, setTimeout() {},
    matchMedia: () => ({ matches: reduced, addEventListener() {} }), requestAnimationFrame(f) { frames.push(f); }, ImageData: class {},
    AudioContext: class { constructor() { audio++; } },
    Worker: class { postMessage() {} },   /* never answers: the pictures keep their size and stay blank */
  };
  const context = vm.createContext({ window, document, console, Math });
  for (const f of CODE) vm.runInContext(read(f), context, { filename: f });
  $("stage").kids = [$("hits"), $("word")]; for (const k of $("stage").kids) k.parent = $("stage");
  const B = window.BECAINA;
  const p = {
    B, $, window, document, audio: () => audio, get S() { return B.S; },
    buttons: () => $("hits").kids.map((k) => k.textContent),
    button: (label) => { B.draw(); const n = $("hits").kids.find((k) => (label instanceof RegExp ? label.test(k.textContent) : k.textContent === label)); assert.ok(n, `no button ${label} in ${p.buttons().join(" | ")}`); return n; },
    /* the keyboard: focus a real button and press it */
    enter: (label) => { const n = p.button(label); key("Tab"); n.focus(); n.fire("click"); B.draw(); },
    key, type: (w) => { $("word").value = w; $("word").fire("input"); key("Enter"); B.draw(); },
    at: (id) => { B.draw(); const h = B.hits.find((q) => q.id === id); assert.ok(h, "nothing at " + id); return h; },
    /* the pointer: only where the thing is drawn */
    click: (id, kind = "mouse", dx = 0, dy = 0) => {
      const h = p.at(id), s = B.size[2], y = Math.max(h.y, h.clip[1]) + 3 + dy, e = { clientX: (h.x + h.w / 2 + dx) * s, clientY: y * s, pointerType: kind, pointerId: 1 };
      $("stage").fire("pointermove", e); B.draw(); $("stage").fire("pointerdown", e); B.draw(); $("stage").fire("pointerup", e); B.draw();
    },
    pass: (ms) => { for (let t = 0; t < ms; t += 50) B.step(50); B.draw(); },
    shows: (s) => { B.draw(); return B.said.join("\n").includes(s); },
    bad: (id) => "b" + B.current().items.find((i) => i.b.bad && i.b.bad[1] === id).n,
    look: () => $("say").textContent,
    pixel: (x, y) => { B.draw(); const c = B.px[y * B.size[0] + x]; return "#" + [c & 255, (c >> 8) & 255, (c >> 16) & 255].map((v) => v.toString(16).padStart(2, "0")).join(""); },
  };
  function key(k) { const e = { key: k, preventDefault() {} }; listeners.keydown.forEach((f) => f(e)); }
  B.draw();
  return p;
}

/* ---- the way through, by keyboard ---- */
{
  const p = open({ reduced: true }), { S } = p;
  assert.strictEqual(p.audio(), 0, "no sound at the start");
  assert.ok(p.shows("GOOD NIGHT") || p.shows("Good night, sleeper."));
  p.enter("A letter from the LAMP OFFICE");
  assert.strictEqual(S.stack.at(-1), "board"); assert.ok(p.shows("ROUND 1: THE BORROWED MARROW")); assert.ok(p.shows("marrow.pic"));
  assert.match(p.$("reader").textContent, /TURNED IT ROUND/);
  p.enter("Go to Lantern Square"); p.enter("The Allotment"); p.enter("Wilf's Whoppers");
  assert.ok(p.shows(">> THE ALLOTMENT >> WILF_TUCKER"));
  assert.ok(!p.B.search("marrow").includes("desmond"), "a page on no list is not found by any word");
  p.key("/"); assert.strictEqual(p.document.activeElement, p.$("word")); p.type("WHOPPER");
  p.enter("GRAND MARROW 1999");
  p.key("l"); p.key("1"); assert.strictEqual(S.aim, 0); assert.match(p.look(), /COPYING/);
  p.enter(/^Shine the lamp on: A striped marrow/);
  assert.strictEqual(S.stack.at(-1), "check"); assert.ok(p.shows("THE THING IS IN A JAR")); assert.ok(!p.shows("THE JAR IS IN THE POST"));
  p.pass(950); assert.ok(p.shows("THE JAR IS IN THE POST")); assert.ok(!p.shows("SOMEBODY IS LOOKING")); p.pass(900); assert.ok(p.shows("SOMEBODY IS LOOKING"));
  assert.strictEqual(S.money, 0); p.pass(1700); assert.ok(p.shows("RULE BROKEN"));
  p.enter("TAKE 40 WINKS"); assert.strictEqual(S.money, 40); assert.ok(p.shows("REMOVED: RULE 1"));
  p.pass(2700); assert.strictEqual(S.mail[0].id, "bell");
  /* spend them */
  p.enter("Home: Lantern Square"); p.enter("The Night Shop"); p.enter(/^MARMALADE: BUY/);
  assert.strictEqual(S.money, 10); assert.strictEqual(S.theme, "lavender", "bought is not installed yet"); assert.strictEqual(S.stack.at(-1), "files");
  p.enter(/^marmalade.skin/); assert.ok(p.shows("Installing MARMALADE...")); p.pass(2700); p.enter(/^Installed! Press to put it on/); assert.strictEqual(S.theme, "marmalade");
  p.key("Escape"); assert.strictEqual(S.toast, null, "Esc first puts the slip away"); p.key("Escape"); assert.ok(!S.stack.includes("files"));
  p.enter(/^SHRIMP: BUY/); assert.strictEqual(S.money, 10); assert.ok(p.shows("SHRIMP costs 30 winks."), "too few winks: refused, nothing taken");
}

/* ---- the line under the screen: the next useful step for where the visitor is ---- */
for (const size of [{}, { width: 360, height: 740 }]) {
  const p = open({ reduced: true, ...size }), { S, B } = p, asleep = /You are asleep/, follow = /Follow a link, or press the magnifying glass/, lamp = /Something on this page breaks a rule. Press the lamp/;
  assert.match(p.look(), asleep); B.go("allotment"); assert.match(p.look(), asleep, "the letter is still closed"); B.go("square");
  p.enter("A letter from the LAMP OFFICE"); assert.match(p.look(), /press Go to Lantern Square/); assert.ok(p.button("Go to Lantern Square"));
  p.enter("Go to Lantern Square"); assert.match(p.look(), follow);
  for (const id of Object.keys(p.window.WEB.PAGES)) {
    B.go(id); assert.doesNotMatch(p.look(), asleep, id);
    assert.match(p.look(), ["desmond", "cocoa", "gloves", "sheep"].includes(id) ? lamp : id === "shop" ? /Buy something/ : follow, id);
  }
  B.lookFor("whopper"); assert.match(p.look(), /Open one of the pages found/); B.lookFor("zebra"); assert.match(p.look(), /No page has that word/);
  B.go("wilf"); p.enter("Your rounds"); assert.match(p.look(), /Round 1 is open/); p.enter("Show the desk"); assert.match(p.look(), /This is your desk/); p.enter("Browser: Becaina Roamer"); assert.match(p.look(), follow);
  B.go("desmond"); p.key("l"); assert.match(p.look(), /Choose the rule/); p.key("1"); assert.match(p.look(), /Lamp lit for COPYING/); p.key("Escape"); assert.match(p.look(), lamp, "the lamp is out again");
  B.chooseRule(0); p.enter(/A striped marrow/); p.pass(3500); p.enter("TAKE 40 WINKS"); assert.match(p.look(), /40 winks/); p.pass(2700); assert.match(p.look(), /A letter from the LAMP OFFICE/);
  B.go("wilf"); assert.match(p.look(), /A new letter is waiting/); p.enter("A letter from the LAMP OFFICE"); assert.match(p.look(), /press Go to Lantern Square/); B.go("wilf"); assert.match(p.look(), follow);
  assert.strictEqual(S.round, "bell");
  /* the board opened from the desk shows the letter too */
  const q = open(size); q.enter("Show the desk"); q.enter(/^Lamplighter board/); assert.match(q.look(), /press Go to Lantern Square/); q.B.go("square"); assert.match(q.look(), follow);
  /* messages of the shop and the installer are not lost */
  q.S.money = 30; q.B.buy("marmalade"); assert.match(q.look(), /marmalade.skin is in FILES/); q.B.openFile(0); q.pass(2700); assert.match(q.look(), /MARMALADE has been installed/); q.B.use("marmalade"); assert.match(q.look(), /Theme: MARMALADE/);
}

/* ---- the second and third rounds, by pointer; nothing gets lost under other windows ---- */
{
  const p = open(), { S, B } = p;
  B.go("desmond"); p.click("lamp"); p.click("rule0"); p.at(p.bad("copy")); S.scroll = 80; p.click(p.bad("copy")); p.click("desk"); p.click("menu"); p.click("menu-web");
  assert.strictEqual(S.stack.at(-1), "check", "the check stays on top"); p.pass(3500); p.click("restart"); p.click("pay");
  assert.ok(S.coins.length === 8 && S.money < 40, "coins fly first"); p.pass(1700); assert.strictEqual(S.money, 40); assert.strictEqual(S.coins.length, 0);
  p.pass(1500); p.click("toast"); assert.strictEqual(S.letter, "bell"); assert.strictEqual(S.stack.at(-1), "board");
  B.go("soup"); assert.match(p.$("reader").textContent, /COCOA/);
  assert.deepStrictEqual([...B.search("cocoa")].sort(), ["cocoa", "soup"]);
  B.go("cocoa"); p.click("lamp"); p.click("rule2"); p.click(p.bad("bell")); p.pass(3500); p.click("pay"); p.pass(4500);
  assert.strictEqual(S.mail[0].id, "flock"); assert.strictEqual(S.money, 80);
  B.go("sheep"); p.click("lamp"); p.click("rule3"); p.click(p.bad("flock")); p.pass(3500); p.click("pay"); p.pass(4500);
  assert.strictEqual(S.mail[0].id, "end"); assert.strictEqual(S.money, 120);
  /* the two small things: ten each, no letter */
  B.go("desmond"); B.chooseRule(1); S.scroll = 200; p.click(p.bad("rude")); p.pass(3500); p.click("pay"); p.pass(4500); assert.strictEqual(S.money, 130);
  B.go("gloves"); B.chooseRule(4); S.scroll = 90; p.click(p.bad("fee")); p.pass(3500); p.click("pay"); p.pass(4500); assert.strictEqual(S.money, 140); assert.strictEqual(S.mail.length, 5);
}

/* ---- wrong reports pay nothing and say why ---- */
{
  const p = open({ reduced: true }), { S, B } = p, report = (page, rule, label) => { B.go(page); B.chooseRule(rule); p.enter(label); p.pass(3500); const s = S.result.s; assert.strictEqual(S.result.ok, false); p.enter("AS YOU WERE"); return s; };
  assert.match(report("desmond", 1, /A striped marrow/), /not under that rule/);
  assert.match(report("wilf", 0, /A striped marrow/), /Nothing wrong/);
  assert.match(report("dj", 2, /A drawing of a red clock/), /does not ring/);
  assert.strictEqual(S.money, 0); assert.strictEqual(S.mail.length, 2); assert.deepStrictEqual(Object.keys(S.found), []);
  B.go("desmond"); B.chooseRule(0); p.enter(/A striped marrow/); p.pass(3500); p.key("Escape"); assert.strictEqual(S.money, 40, "Esc takes the winks, it does not lose them");
  B.chooseRule(0); p.enter(/A striped marrow/); p.pass(3500); assert.match(S.result.s, /already/); p.enter("AS YOU WERE"); assert.strictEqual(S.money, 40, "nothing is paid twice");
  p.key("l"); p.key("3"); p.key("Escape"); assert.strictEqual(S.aim, null);
}

/* ---- the flock ---- */
{
  const infect = (more = {}) => { const p = open(more); p.B.go("sheep"); p.enter("GET free_sheep.nap"); p.enter(/^free_sheep.nap/); p.pass(2700 + 3500); assert.ok(p.S.sheep.length > 10); assert.ok(p.shows("COUNTED: 0 OF 10")); return p; };
  const a = infect(); for (let i = 0; i < 9; i++) a.enter("A sheep. Count it"); assert.ok(a.shows("COUNTED: 9 OF 10")); a.enter("A sheep. Count it"); assert.strictEqual(a.S.sheep.length, 0); assert.strictEqual(a.S.blocks.length, 0); assert.ok(a.shows("Ten. The rest have gone"));
  const b = infect(); b.S.owned.push("roller"); b.enter("Programs"); b.enter("Lint Roller"); assert.strictEqual(b.S.sheep.length, 0);
  const c = infect({ width: 360, height: 740 }); for (let i = 0; i < 10; i++) { const h = c.B.hits.filter((q) => q.id && q.id.startsWith("sheep")).pop(); c.click(h.id, "touch"); } assert.strictEqual(c.S.sheep.length, 0, "by touch, at 360 px");
}

/* ---- helper, settings, radio, tune, words, kept pages ---- */
{
  const p = open({ reduced: true }), { S, B } = p;
  B.go("shop"); p.enter(/^MOTHILDA: TAKE IT/); p.enter(/^mothilda.nap/); p.pass(2700); assert.ok(p.shows("I am Mothilda"));
  p.enter("Yes, please"); assert.match(p.look(), /Wilf/); p.enter("Another one"); assert.match(p.look(), /WHOPPER/); p.enter("Another one"); assert.match(p.look(), /GRAND MARROW 1999/); p.enter("Thanks"); assert.strictEqual(S.helper, null);
  p.enter("Show the desk"); p.enter("Settings"); p.enter(/^WALLPAPER is QUILT HILL/); p.enter("Leave"); assert.strictEqual(S.wall, "quilt", "left without keeping"); S.owned.push("shrimp");
  p.enter("Settings"); p.enter(/^THEME is LAVENDER/); p.enter(/^WALLPAPER is QUILT HILL/); p.enter("Keep"); assert.strictEqual(S.theme, "shrimp"); assert.strictEqual(S.wall, "gingham");
  S.owned.push("radio"); p.enter("Night Radio"); assert.strictEqual(p.audio(), 0);
  B.go("dj"); p.enter(/^Play or stop the tune/); assert.ok(p.shows("The Moth Who Paid Rent")); B.go("rules"); p.enter("Play the tune of this page"); assert.ok(p.shows("No tune on this page"));
  p.enter("Search for a word"); p.type("zebra"); assert.ok(p.shows("Nobody has written \"zebra\"."), "an unknown word gets an answer"); p.type("  "); assert.strictEqual(S.page, "?zebra");
  p.enter("Search again for zebra"); B.go("wilf"); p.enter("Search for duck"); assert.strictEqual(S.page, "?duck"); p.enter("Back"); assert.strictEqual(S.page, "wilf"); p.enter("Forward"); assert.strictEqual(S.page, "?duck"); p.enter("Back");
  p.enter("Pages you keep"); p.enter("Keep this page"); assert.deepStrictEqual([...S.pins], ["wilf"]);
  p.enter("Who made this page"); assert.ok(p.shows("WILFRED TUCKER")); p.enter(/^See all pages by Wilf_Tucker/); assert.strictEqual(S.page, "?by wilf_tucker");
  B.go("desmond"); p.enter("Who made this page"); assert.ok(p.shows("NO PAGES ON THE LIST"));
}

/* ---- every page fits, on both grids, and leads somewhere ---- */
for (const width of [1920, 360]) {
  const p = open({ width, height: width === 360 ? 740 : 1140 }), { B, window } = p, seen = new Set(), pages = window.WEB.PAGES;
  assert.deepStrictEqual([...B.size], width === 360 ? [180, 324, 2] : [480, 270, 4]);
  const walk = (id) => { if (seen.has(id)) return; seen.add(id); B.go(id); const { items, w } = B.current(); for (const it of items) { assert.ok(it.x >= -3 && it.x + it.w <= w + 3, `${width} px, ${id}: ${it.b.s || it.b.pic} is ${it.x} to ${it.x + it.w} of ${w}`); (it.lines || []).forEach((l) => assert.ok(window.LETTERS.width(l, it.f) <= w - 6, `${width} px, ${id}: "${l}"`)); if (it.b.to) walk(it.b.to); } };
  walk("square"); assert.strictEqual(seen.size, 13, "thirteen pages by links alone");
  assert.deepStrictEqual(Object.keys(pages).filter((id) => !seen.has(id)).sort(), ["cocoa", "desmond"], "two by search only");
}
{ /* touch: a drag scrolls and does not press; a near miss still counts */
  const p = open({ width: 360, height: 740 }), { B, S } = p; B.go("wilf"); const y = 400, e = (yy) => ({ clientX: 150, clientY: yy, pointerType: "touch", pointerId: 1 });
  p.$("stage").fire("pointerdown", e(y)); p.$("stage").fire("pointermove", e(y - 120)); p.$("stage").fire("pointerup", e(y - 120)); assert.strictEqual(S.scroll, 60); assert.strictEqual(S.page, "wilf");
  p.click("lamp", "touch", 0, 9); assert.strictEqual(S.panel, "rules"); p.click("rule0", "touch"); assert.strictEqual(S.panel, null, "the column makes room on a phone"); assert.strictEqual(S.aim, 0);
}

/* ---- a phone on its side: every rule, the pay and the settings stay on the screen ---- */
{
  const p = open({ width: 740, height: 360, reduced: true }), { S, B } = p, seen = (id) => { const h = p.at(id); assert.ok(h.y >= 0 && h.y + h.h <= B.size[1], `${id} ends at ${h.y + h.h} of ${B.size[1]}`); };
  assert.deepStrictEqual([...B.size], [370, 160, 2]); B.go("desmond"); p.click("lamp", "touch"); ["rule0", "rule4", "cancel"].forEach(seen); p.click("rule4", "touch"); assert.strictEqual(S.aim, 4); assert.strictEqual(S.panel, "rules");
  B.chooseRule(0); p.enter(/A striped marrow/); p.pass(3500); seen("pay"); p.click("pay", "touch"); assert.strictEqual(S.money, 40); p.enter("Show the desk"); p.enter("Settings"); seen("set-save");
}

/* ---- measures of the frames (press kit 2, 4 and 5; Steam 7 and 10) ---- */
{
  const p = open({ reduced: true }), { S, B } = p; B.go("wilf"); S.toast = null;
  assert.strictEqual(p.pixel(1, 150), "#9bc7f5"); assert.strictEqual(p.pixel(3, 150), "#884bd3"); assert.strictEqual(p.pixel(20, 150), "#141414"); assert.strictEqual(p.pixel(150, 18), "#bf4ad4"); assert.strictEqual(p.pixel(476, 150), "#8990f5"); assert.strictEqual(p.pixel(430, 38), "#6b6b70");
  const lay = B.current(); assert.strictEqual(lay.w, 300); assert.notStrictEqual(p.pixel(90, 150), "#141414"); assert.strictEqual(p.pixel(89, 150), "#141414"); assert.strictEqual(p.pixel(390, 150), "#141414");
  for (const [id, x, y, w, h] of [["back", 6, 22, 13, 10], ["ahead", 24, 22, 13, 10], ["pins", 42, 22, 13, 10], ["lamp", 60, 22, 13, 10], ["search", 434, 22, 13, 10], ["who", 452, 22, 13, 10]]) { p.B.draw(); const q = B.hits.find((k) => k.id === id); assert.deepStrictEqual([q.x, q.y, q.w, q.h], [x, y, w, h], id); }
  S.theme = "marmalade"; assert.strictEqual(p.pixel(1, 150), "#ffae00"); assert.strictEqual(p.pixel(3, 150), "#f7572a"); assert.strictEqual(p.pixel(425, 14), "#3f120c");
  S.theme = "lavender"; B.go("desmond"); B.chooseRule(0); p.enter(/A striped marrow/); assert.strictEqual(p.pixel(340, 120), "#f5b399"); p.pass(3500); p.enter("TAKE 40 WINKS");
  p.enter("Your rounds"); p.enter("LETTERS"); assert.strictEqual(p.pixel(300, 30), "#ca2a94"); assert.strictEqual(p.pixel(300, 44), "#2d092d"); assert.strictEqual(p.pixel(300, 260), "#2d092d");
}

/* ---- pictures: computed for real, once ---- */
{
  let sent = null; const context = vm.createContext({ self: { postMessage: (m) => { sent = m; } }, Math }); vm.runInContext(read("pictures.js"), context); const get = (n) => { context.self.onmessage({ data: n }); return sent; };
  const a = get("duck"), b = get("gloveBlue"); assert.deepStrictEqual([a.w, a.h, b.w, b.h], [48, 48, 44, 52]);
  const steps = new Set([0, 51, 102, 153, 204, 255]), line = parseInt("103d7a", 16); let n = 0; for (const c of a.p) if (c && (c & 0xffffff) !== line) { n++; assert.ok(steps.has(c & 255) && steps.has((c >> 8) & 255) && steps.has((c >> 16) & 255), "only the 216 colours"); } assert.ok(n > 400, `only ${n} dots`);
}

/* ---- homage: nothing protected in the interface, and no way out to other hosts ---- */
{
  const all = (HTML + CODE.map(read).join("\n") + read("style.css")).replaceAll("hypnospace-hypnos", "");
  for (const name of [/hypnos/i, /merchantsoft/i, /professor/i, /enforcer/i, /hypnocoin/i, /tendershoot/i, /teentopia/i, /goodtime/i, /open eyed/i, /coolpunk/i, /the cafe/i, /gumshoe|gooper/i, /zane/i, /squisher/i, /dreamsettler/i, /seepage/i, /\bHSPD\b/i, /outlaw/i, /quickcheck/i]) assert.ok(!name.test(all), `${name} is in the interface`);
  assert.ok(!/https?:\/\//.test(all), "no address of another host");
  assert.match(HTML, /<nav class="site-bar"[^>]*>\s*<a href="\.\.\/">/);
}

console.log("ok — hypnospace-hypnos");
