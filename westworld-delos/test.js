"use strict";
/* ARGILA: the page's own scripts on a DOM stub. Run: node westworld-delos/test.js */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context2d = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
class El {
  constructor(tag = "div") { Object.assign(this, { tagName: tag.toUpperCase(), attrs: {}, on: {}, kids: [], html: "", textContent: "", value: "", hidden: true, disabled: false, dataset: {}, style: {}, width: 0, height: 0, tabIndex: 0, id: "" }); this.classList = { toggle() {} }; this.g = context2d(); }
  set innerHTML(v) { this.html = v; this.kids = [...v.matchAll(/<button[^>]*data-do="([^"]+)"/g)].map((m) => { const b = new El("button"); b.attrs["data-do"] = m[1]; return b; }); }
  get innerHTML() { return this.html; }
  get children() { return this.kids; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(t, f) { (this.on[t] ??= []).push(f); }
  contains() { return false; }
  focus() { document.activeElement = this; }
  getContext() { return this.g; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 300 }; }
}
const ids = new Map(), $ = (id) => { if (!ids.has(id)) { const e = new El(); e.id = id; ids.set(id, e); } return ids.get(id); };
const media = { reduced: true, narrow: false };
globalThis.window = globalThis;
globalThis.document = Object.assign(new El(), { getElementById: $, createElement: (t) => new El(t), activeElement: null });
globalThis.matchMedia = (q) => ({ get matches() { return /reduced/.test(q) ? media.reduced : media.narrow; }, addEventListener() {} });
globalThis.addEventListener = () => {};
globalThis.requestAnimationFrame = () => {};
for (const f of ["shapes.js", "people.js", "app.js"]) vm.runInThisContext(fs.readFileSync(path.join(__dirname, f), "utf8"), { filename: f });

const A = globalThis.ARGILA, { S, act, step, draw, NAMES } = A;
const at = (n) => NAMES.indexOf(n);
const settle = () => { step(16); draw(); };
const press = (key, target = null) => { let stopped = false; document.on.keydown.forEach((f) => f({ key, target, preventDefault() { stopped = true; } })); settle(); return stopped; };
const barLength = (i) => { const g = A.wheelSvg().split("<g transform=\"rotate(").filter((s) => s.includes("<rect")); return Number(/height="([\d.]+)"/.exec(g[i])[1]); };

/* ---- the wheel is the one of the frame: two rings of 60, names of our own ---- */
assert.strictEqual(NAMES.length, 120);
assert.strictEqual(new Set(NAMES).size, 120, "every trait has its own name");
assert.ok(A.MAIN_AT.every((i) => i >= 0) && A.RADAR_AT.length === 20 && A.RADAR_AT.every((i) => i >= 0), "the five columns and the 20 axes are traits of the wheel");
assert.deepStrictEqual(A.MAIN_AT.map((i) => S.draft[i]), [14, 10, 10, 5, 16], "the columns open as in the frame");
const a13 = (4.74 + 6 * 13) * Math.PI / 180;
assert.strictEqual(A.wheelHit(483 + 380 * Math.sin(a13), 547 - 380 * Math.cos(a13)).i, 13, "a press on the outer ring finds the name");
assert.strictEqual(A.wheelHit(483 + 230 * Math.sin(a13), 547 - 230 * Math.cos(a13)).i, 73, "and on the inner ring");
assert.strictEqual(A.wheelHit(483, 547), null, "the dial is not a name");
assert.strictEqual(A.wheelHit(483, 547 - 380).i, 59, "just before the top, the ring closes on itself");

/* ---- main interaction: change, see it follow, upload, hear it, undo ---- */
settle();
const temper = at("Temper"), firstAnswer = $("answer").innerHTML, firstBar = barLength(temper);
assert.strictEqual(S.sel, temper);
for (let i = 0; i < 8; i++) press("ArrowUp");
assert.strictEqual(S.draft[temper], 13);
assert.ok(barLength(temper) > firstBar, "the bar of the wheel grows");
assert.match(A.radarSvg(), /Temper \(13\)/, "the radar follows");
assert.strictEqual(S.shown[temper], 13, "with reduced motion the drawing jumps to the value");
assert.strictEqual(S.saved[0][temper], 5, "nothing is uploaded yet");
assert.match($("answer").innerHTML, /1 change not uploaded/);
assert.strictEqual($("upload").disabled, false);
assert.strictEqual(A.shift(), 40);
press("Enter");
assert.strictEqual(S.saved[0][temper], 13, "Enter uploads");
assert.notStrictEqual($("answer").innerHTML, firstAnswer, "the person answers differently");
assert.match($("answer").innerHTML, /Then you knocked/);
assert.match(S.log.at(-1), /Odila {2}Temper 5 → 13/, "the watch room has it in its log");
press("z"); assert.strictEqual(S.saved[0][temper], 5, "Z undoes the upload");
assert.match(S.log.at(-1), /upload undone/);
for (let i = 0; i < 8; i++) press("z");
assert.strictEqual(S.draft[temper], 5); assert.strictEqual($("answer").innerHTML, firstAnswer, "and everything is as before");
assert.strictEqual($("undo").disabled, true);
press("z"); assert.strictEqual(S.draft[temper], 5, "undo with nothing left does nothing");

/* ---- cancel ---- */
press("ArrowDown"); press("Escape");
assert.strictEqual(S.draft[temper], 5, "Esc drops what was not uploaded");
press("z"); assert.strictEqual(S.draft[temper], 4, "and that can be undone too"); press("Escape");

/* ---- over 16: a second confirmation ---- */
for (let i = 0; i < 11; i++) press("ArrowUp");
press("Enter"); assert.strictEqual(S.saved[0][temper], 16, "16 goes up at once");
press("ArrowUp"); press("Enter");
assert.strictEqual(S.saved[0][temper], 16, "17 waits");
assert.strictEqual($("confirm").hidden, false); assert.match($("confirmText").textContent, /Temper 17/);
press("ArrowUp"); assert.strictEqual(S.draft[temper], 17, "nothing moves while it asks");
press("Escape"); assert.ok(!S.over && S.draft[temper] === 17 && S.saved[0][temper] === 16, "Go back keeps the change waiting");
act("upload"); act("confirm"); settle();
assert.strictEqual(S.saved[0][temper], 17); assert.strictEqual($("confirm").hidden, true);

/* ---- limits, columns, any trait ---- */
for (let i = 0; i < 9; i++) press("ArrowUp"); assert.strictEqual(S.draft[temper], 20, "20 is the top");
press("Escape");
press("1"); for (let i = 0; i < 30; i++) press("ArrowDown"); assert.strictEqual(S.draft[at("Quick mind")], 1, "1 is the bottom");
press("Enter");
assert.ok(!/\. \S/.test(A.answerFor(0, 2, S.saved[0], S.changed).text), "a slow mind gives one sentence");
assert.deepStrictEqual(A.barHit(1080, 987), { i: A.MAIN_AT[0], v: 1 }); assert.deepStrictEqual(A.barHit(1305, 690), { i: A.MAIN_AT[4], v: 20 });
for (let i = 0; i < 120; i++) for (const v of [2, 18]) {
  const vals = S.saved[1].slice(); vals[i] = v;
  assert.ok(A.answerFor(1, i % 5, vals, i).gesture, `${NAMES[i]} at ${v} shows in the answer`);
}
for (let p = 0; p < 5; p++) for (let q = 0; q < 5; q++) assert.ok(!/[{}]|undefined/.test(A.answerFor(p, q, S.saved[p]).text));

/* ---- keys do not fight the controls ---- */
const before = S.draft.slice();
press("ArrowUp", { tagName: "INPUT", getAttribute: () => null }); press("ArrowUp", { tagName: "SELECT", getAttribute: () => null });
assert.deepStrictEqual(S.draft, before, "the arrows stay with a focused control");
assert.strictEqual(press("Enter", { tagName: "BUTTON", getAttribute: () => null }), false, "Enter stays with a focused button");

/* ---- the handset: four states, and a weak line ---- */
act("who:3"); act("locate"); settle();
assert.strictEqual(S.view, "field"); assert.match($("handSay").textContent, /Quirze, goatherd, is in sector 31/);
press("Enter"); assert.strictEqual(S.hand.step, "menu");
press("Enter"); assert.strictEqual(S.hand.step, "ring");
step(2300); draw(); assert.strictEqual(S.hand.step, "call");
step(4000); draw(); assert.match(A.handSvg(), /A WEAK LINE/); assert.match(A.handSvg(), />00:04</); assert.match($("handSay").textContent, /…/);
step(9000); draw(); assert.match(A.handSvg(), /A WEAK LINE/, "it does not clear by itself");
press("h"); step(1000); draw(); assert.match(A.handSvg(), /THE LINE IS CLEAR/); assert.doesNotMatch($("handSay").textContent, /…/);
press("e"); assert.strictEqual(S.hand.step, "map"); assert.match(S.log.at(-1), /call to the watch room, 00:1/);
press("g"); assert.strictEqual(S.hand.app, "ground"); assert.match(A.handSvg(), /\[31\]/);
const zoom = S.hand.zoom; press("+"); assert.ok(S.hand.zoom > zoom); press("s"); assert.strictEqual(S.hand.zoom, 1, "a new sector opens from the start");
assert.ok(A.contours(0, 32).flat().length > 5000 && A.contours(0, 32).flat().every(Number.isFinite), "contour lines of the traced sector");
act("hand:lock"); settle(); assert.match(A.handSvg(), /Locked/); press("Enter"); assert.strictEqual(S.hand.app, "locate");

/* ---- the watch room ---- */
press("F3"); assert.strictEqual(S.view, "room");
for (const [k, x, y] of [[0, 300, 150], [1, 1200, 150]]) { const [u, v] = A.toRoom[k](x, y), [X, Y] = A.toDesk[k](u, v); assert.ok(Math.hypot(X - x, Y - y) < .01, "the console in the room and the flat one are the same"); }
A.deskPress(960, 145); assert.strictEqual(S.who, 1, "a portrait follows a person");
A.deskPress(848 + 50, 150); assert.strictEqual(S.room.hour, 6, "the ring sets the hour");
A.deskPress(806, 40); assert.strictEqual(S.room.lamps[0], true, "a square lights the relief");
settle(); press("ArrowUp"); assert.strictEqual(S.room.hour, 6.5); press("c"); assert.strictEqual(S.room.close, 1);
press("Enter"); assert.strictEqual(S.view, "profile"); assert.strictEqual(S.who, 1);

/* ---- narrow, and nothing of the series on the screens ---- */
media.narrow = true; for (const v of ["profile", "field", "room"]) { act("view:" + v); A.redraw("all"); draw(); } assert.match($("loupe").innerHTML, /Temper|Quick mind/);
const all = ["index.html", "people.js", "shapes.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join().replace("../docs/westworld-delos.html", "") + A.wheelSvg() + A.radarSvg() + $("base").html + $("head").html + $("nodes").html;
assert.doesNotMatch(all, /delos|westworld|sweetwater|maeve|dolores|bernard|bulk apperception|\bhost\b|\bmaze\b/i);
assert.doesNotMatch(["index.html", "style.css", "app.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join().replace(/http:\/\/www\.w3\.org\S*/g, ""), /https?:\/\//, "no network requests");

console.log("westworld-delos/test.js: all assertions passed");
