"use strict";
/* DOM-stub test for cyberpunk-braindance. Covers the recording editor (play,
   forward, rewind, restart, layers, scan of every clue, end of the recording),
   the 5x5 code matrix (order of the picks, buffer, clock, win and the three
   ways to lose), the link between both, sound off by default, reduced motion,
   and the game's names staying out of the interface.
   Run: node cyberpunk-braindance/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const html = read("index.html"), css = read("style.css"), scene = read("scene.js"), app = read("app.js");

function load({ reduced = false, width = 1920, paint = false } = {}) {
  const ids = new Map(), heard = [];
  let written = "", frame = null;
  const data = (tag) => Object.fromEntries([...tag.matchAll(/\bdata-([a-z]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  class El {
    constructor(id, tag = "") {
      Object.assign(this, { id, tag, dataset: data(tag), attrs: {}, props: {}, set: new Set(), textContent: "", hidden: / hidden/.test(tag), clientWidth: width, offsetWidth: 1 });
      this.classList = { toggle: (c, on) => { if (on) this.set.add(c); else this.set.delete(c); } };
      this.style = { setProperty: (k, v) => { assert.ok(!/NaN|undefined/.test(v), `bad ${k} in ${id}: ${v}`); this.props[k] = v; } };
    }
    set innerHTML(v) {
      assert.ok(!/NaN|undefined|Infinity/.test(v), "bad drawing in " + this.id);
      written += v; this.html = v; this.textContent = v.replace(/<[^>]*>/g, "");
      for (const m of v.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)) ids.set(m[1], new El(m[1], m[0]));
    }
    get innerHTML() { return this.html ?? ""; }
    setAttribute(k, v) { assert.ok(!/NaN|undefined/.test(v), `bad ${k} in ${this.id}: ${v}`); this.attrs[k] = v; }
    focus() { document.activeElement = this; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 1048, height: 160 }; }
    getContext() { return { canvas: this, createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData(i) { frame = i; } }; }
    closest(sel) {
      return sel.split(",").some((s) => { s = s.trim(); const d = /^\[data-(\w+)\]$/.exec(s); return d ? d[1] in this.dataset : s[0] === "#" ? s === "#" + this.id : s === "button" ? /^<button/.test(this.tag) : s === "[role=slider]" && /role="slider"/.test(this.tag); }) ? this : null;
    }
  }
  for (const m of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)) { assert.ok(!ids.has(m[1]), "repeated id " + m[1]); ids.set(m[1], new El(m[1], m[0])); }
  const canvas = ids.get("view"); canvas.width = 800; canvas.height = 450;
  const listener = () => ({ on: {}, addEventListener(t, fn) { this.on[t] = fn; } });
  const document = { ...listener(), activeElement: null, getElementById: (id) => ids.get(id) ?? null };
  class AudioContext {
    constructor() { heard.push("context"); this.currentTime = 0; }
    createOscillator() { return { frequency: {}, connect() {}, start() { heard.push("start"); }, stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    resume() {}
  }
  let raf = null, clock = 0;
  const window = { ...listener(), AudioContext, matchMedia: () => ({ matches: reduced }), requestAnimationFrame: (fn) => { raf = fn; } };
  /* in a vm context every use of Math is far slower */
  const run = (src, filename, names) => vm.compileFunction(src, Object.keys(names), { filename })(...Object.values(names));
  run(scene, "scene.js", { window });
  /* painting is slow and only one part looks at the picture */
  if (!paint) window.SCENE.render = (ctx, t) => window.SCENE.world(t);
  run(app, "app.js", { window, document, SCENE: window.SCENE });
  const C = window.CALITJA, none = new El("body");
  const key = (type, k, on = none, more = {}) => { let stopped = false; window.on[type]({ key: k, target: on, preventDefault() { stopped = true; }, ...more }); return stopped; };
  const point = (type, id, more = {}) => document.on[type]({ target: id ? ids.get(id) : none, button: 0, clientX: 0, clientY: 0, preventDefault() {}, ...more });
  return {
    C, E: C.E, M: C.M, ids, heard, written: () => written, frame: () => frame,
    text: (id) => ids.get(id).textContent, down: (k, on, more) => key("keydown", k, on, more), up: (k) => key("keyup", k), press(k, on) { key("keydown", k, on); key("keyup", k); },
    point, click: (id, detail = 1) => point("click", id, { detail }),
    wait(seconds) { for (let i = 0; i < Math.round(seconds * 50); i++) { clock += 20; const fn = raf; raf = null; fn(clock); } },
  };
}
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a}, expected ${b}`);
const plain = (v) => JSON.parse(JSON.stringify(v));

/* ---- the playhead, by keyboard (A- speeds) ---- */
{
  const p = load(), { E } = p;
  assert.strictEqual(p.text("stamp"), "00:00"); assert.strictEqual(E.run, "pause", "it opens in pause");
  p.wait(1); assert.strictEqual(E.t, 0, "nothing moves in pause");
  assert.ok(p.down(" "), "Space must not scroll the page"); p.up(" "); p.wait(10);
  near(E.t, 10, 0.1, "plays at 1x"); assert.match(p.text("stamp"), /00:(09|10)/);
  p.press(" "); const t = E.t; p.wait(1); assert.strictEqual(E.t, t, "Space pauses");
  p.down("e"); p.wait(2); p.up("e"); near(E.t - t, 4, 0.1, "forward is 2x"); assert.strictEqual(E.run, "pause", "letting go stops");
  p.C.seek(10); p.down("q"); p.wait(1); near(E.t, 8.7, 0.15, "rewind starts slow"); p.wait(3.5); near(E.t, 0, 0.15, "ten seconds back in 4.5"); p.up("q");
  p.C.seek(30); p.down("r"); p.wait(0.2); assert.strictEqual(E.t, 30, "a short press does not restart"); p.wait(0.4); assert.strictEqual(E.t, 0, "holding R restarts in under a second"); p.up("r");
  p.C.seek(53.5); p.press(" "); p.wait(1);
  assert.strictEqual(E.t, 54); assert.strictEqual(E.run, "pause"); assert.strictEqual(p.ids.get("over").hidden, false, "the end shows its sign");
  p.press(" "); p.wait(0.5); near(E.t, 0.5, 0.1, "playing from the end starts again");
  p.down("e"); p.wait(0.1); p.point("pointerup"); p.wait(0.1); assert.strictEqual(E.run, "pause", "a lost key does not leave it running");
}
/* ---- by pointer ---- */
{
  const p = load(), { E } = p;
  p.C.seek(20); p.point("pointerdown", "hold-ff"); p.wait(1); p.point("pointerup"); near(E.t, 22, 0.1, "the button is held, not clicked"); p.click("hold-ff"); near(E.t, 22, 0.1, "its click adds nothing");
  p.click("hold-rew", 0); near(E.t, 20, 0.1, "a click without a pointer goes one step");
  p.point("pointerdown", "time", { clientX: 29 + 1007 / 2 }); near(E.t, 27, 0.01, "the timeline goes to the pointer");
  p.point("pointermove", "", { clientX: 5000 }); assert.strictEqual(E.t, 54); p.point("pointermove", "", { clientX: -50 }); assert.strictEqual(E.t, 0, "and stops at its ends"); p.point("pointerup");
  p.down("ArrowRight", p.ids.get("time")); assert.strictEqual(E.t, 1, "arrows on the timeline move the playhead"); assert.strictEqual(E.cam.yaw, 0);
  p.point("pointerdown", "view", { clientX: 100 }); p.point("pointermove", "view", { clientX: 50 }); assert.ok(E.cam.yaw > 0.05, "dragging turns the view"); p.point("pointerup");
  const yaw = E.cam.yaw; p.point("pointermove", "view", { clientX: 0 }); assert.strictEqual(E.cam.yaw, yaw);
  p.down("w"); p.wait(60); p.up("w"); assert.ok(E.cam.z <= 8.2 && E.cam.x <= 4.6, "you cannot walk through the walls");
}
/* ---- layers and clues ---- */
{
  const p = load(), { C, E } = p, clues = C.SCENE.CLUES;
  p.press("l"); assert.strictEqual(E.layer, "thermal"); assert.strictEqual(p.text("layer"), "THERMAL"); assert.strictEqual(p.ids.get("editor").dataset.layer, "thermal");
  p.press("l"); p.press("l"); assert.strictEqual(E.layer, "visual"); p.press("3"); assert.strictEqual(E.layer, "audio"); p.press("1");
  assert.deepStrictEqual(plain(C.sections("visual")), { cuts: [[8, 18], [32, 43], [38, 46]], cross: [[38, 43]] }, "two clues cross");
  /* wrong time, wrong layer, playback: no scan */
  C.seek(3); p.down("f"); p.wait(3); p.up("f"); assert.strictEqual(E.found.length, 0); assert.match(p.text("guide"), /hatched/);
  C.seek(24); p.down("f"); p.wait(3); p.up("f"); assert.strictEqual(E.found.length, 0); assert.match(p.text("guide"), /thermal/);
  C.seek(10); p.press("v"); p.down("f"); p.wait(3); p.up("f"); assert.strictEqual(E.found.length, 0, "no scan in playback"); p.press("l"); assert.strictEqual(E.layer, "visual"); p.press("v");
  /* a hold that is too short */
  p.wait(0.1); p.point("pointerdown", "m-screen"); p.wait(1); p.point("pointerup"); p.wait(1); assert.strictEqual(E.found.length, 0, "a short hold does not scan");
  /* a hold that runs out of its section */
  C.seek(17.5); p.press(" "); p.wait(0.1); p.point("pointerdown", "m-screen"); p.wait(2); p.point("pointerup"); assert.strictEqual(E.found.length, 0, "the section ended first"); p.press(" ");
  for (const c of clues) {
    C.setLayer(c.layer); C.seek(c.from + 0.5);
    const before = C.sections(c.layer).cuts.length;
    p.down("f"); p.wait(4); p.up("f");
    assert.ok(E.found.includes(c.id), c.id + " can be scanned from where you stand");
    assert.strictEqual(C.sections(c.layer).cuts.length, before - 1, "a scanned clue leaves the track");
    assert.strictEqual(p.ids.get("data").hidden, false); assert.strictEqual(p.text("d-name"), c.name);
    assert.strictEqual(p.ids.get("cam").hidden, !c.camera);
  }
  assert.strictEqual(new Set(E.found).size, clues.length); assert.match(p.text("goal"), /Oda has the starter/);
  p.press("z"); assert.strictEqual((p.ids.get("clues").innerHTML.match(/data-clue/g) || []).length, clues.length);
  p.press("Escape"); assert.strictEqual(p.ids.get("data").hidden, true);
  p.press("h"); assert.strictEqual(p.ids.get("help").hidden, false); p.press("h"); assert.strictEqual(p.ids.get("help").hidden, true);
}
/* ---- the picture: each layer in its colours (A-) ---- */
{
  const p = load({ paint: true }), { C } = p;
  const mean = () => { const d = p.frame().data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k]; return m.map((v) => v / d.length * 4); };
  C.seek(16); C.draw(); const visual = mean();
  C.setLayer("thermal"); C.E.tear = 0; C.draw(); const thermal = mean();
  C.setLayer("audio"); C.E.tear = 0; C.draw(); const audio = mean();
  assert.ok(thermal[2] > thermal[0] * 1.3, "thermal is blue: " + thermal); assert.ok(audio[1] > audio[0] * 1.2 && audio[1] > audio[2] * 1.1, "audio is green: " + audio);
  assert.ok(Math.max(...visual) < 70, "visual is dark: " + visual);
}
/* ---- the matrix: the table of the frame p2_08_54 ---- */
const table = (C) => {
  C.newLock(0);
  "E9 55 1C 1C BD 55 BD 1C 1C BD 55 55 BD 55 1C 55 1C 55 BD 1C 1C 1C 1C 1C E9".split(" ").forEach((v, i) => { C.M.cells[Math.floor(i / 5)][i % 5].code = v; });
  C.M.wanted[0].codes = ["1C", "BD"]; C.drawLock();
};
{
  const p = load(), { C, M } = p;
  p.press("F2"); assert.strictEqual(p.ids.get("lock").hidden, false); assert.strictEqual(p.ids.get("editor").hidden, true);
  table(C);
  p.wait(5); assert.strictEqual(p.text("left"), "30.00", "the clock waits for the first pick (A-)");
  assert.strictEqual(C.pick(1, 2), false, "the first code comes from the top row");
  p.click("c02"); assert.deepStrictEqual([...M.buffer], ["1C"]); assert.strictEqual(M.axis, "col"); assert.strictEqual(M.line, 2);
  p.wait(1); near(+p.text("left"), 29, 0.05, "the clock runs"); assert.match(p.text("left"), /^\d\d\.\d\d$/);
  assert.match(p.ids.get("c02").tag, /used/); assert.strictEqual(C.pick(0, 2), false, "a used code is gone"); assert.strictEqual(C.pick(1, 1), false, "only the column now");
  p.press("ArrowDown"); assert.deepStrictEqual(plain(M.at), { r: 2, c: 2 }); p.press("ArrowRight"); assert.deepStrictEqual(plain(M.at), { r: 2, c: 2 }, "no move across the column");
  p.press("f"); assert.strictEqual(M.wanted[0].state, "open"); assert.match(p.ids.get("wanted").innerHTML, /OPENED/);
  p.wait(4); assert.strictEqual(M.phase, "done"); assert.match(p.text("verdict"), /OPEN/); assert.ok(!p.ids.get("result").set.has("bad"));
  p.click("leave"); assert.strictEqual(M.phase, "pick"); assert.strictEqual(M.buffer.length, 0); assert.strictEqual(p.text("left"), "30.00");
  /* codes before the sequence do not matter; rows follow columns */
  table(C); C.pick(0, 0); assert.strictEqual(M.line, 0); C.pick(4, 0); assert.strictEqual(M.axis, "row"); assert.strictEqual(M.line, 4); C.pick(4, 1); assert.ok(C.pick(1, 1)); assert.strictEqual(M.wanted[0].state, "open");
  /* no room left */
  table(C); C.pick(0, 0); C.pick(1, 0); assert.strictEqual(M.phase, "pick"); C.pick(1, 1); assert.strictEqual(M.phase, "fill", "one place cannot hold two codes"); p.wait(3); assert.match(p.text("verdict"), /NO ROOM/); assert.ok(p.ids.get("result").set.has("bad"));
  p.press("Enter"); assert.strictEqual(M.phase, "pick", "Enter leaves");
  /* out of time */
  table(C); C.pick(0, 0); p.wait(29.5); assert.strictEqual(M.phase, "pick"); p.wait(4); assert.strictEqual(M.phase, "done"); assert.match(p.text("verdict"), /TIME RAN OUT/); assert.strictEqual(p.text("left"), "0.00"); assert.strictEqual(C.pick(1, 0), false);
  /* closed by the visitor */
  table(C); p.press("Escape"); p.wait(3); assert.match(p.text("verdict"), /YOU CLOSED IT/);
  p.press("Escape"); p.press("h"); assert.strictEqual(p.ids.get("lockhelp").hidden, false); p.press("Escape"); assert.strictEqual(M.phase, "pick", "Escape closes the help first");
  /* a key on a focused button is left to the browser, so it does not count twice */
  assert.strictEqual(p.down("Enter", p.ids.get("c00")), false); assert.strictEqual(M.buffer.length, 0);
}
/* ---- every table can be opened, on both levels ---- */
{
  const { C, M } = load();
  for (const level of [0, 1]) for (let i = 0; i < 60; i++) {
    C.newLock(level);
    assert.ok(M.wanted.every((w) => w.codes.length === (level && w !== M.wanted[0] ? 3 : 2)));
    for (const [r, c] of plain(M.walk)) if (M.phase === "pick") assert.ok(C.pick(r, c), "the walk is legal");
    assert.ok(M.wanted.every((w) => w.state === "open"), "the walk opens everything"); assert.ok(M.buffer.length <= C.LOCKS[level].buffer);
  }
  assert.strictEqual(C.progress(["1C", "1C", "BD"], ["1C", "1C", "1C"]), 2, "a repeated code keeps its place");
  assert.strictEqual(C.progress(["1C", "BD"], ["BD", "55"]), 0);
}
/* ---- the lock gives the message back ---- */
{
  const p = load(), { C, E } = p;
  C.discover("phone"); assert.match(p.text("d-note"), /locked/); assert.strictEqual(p.ids.get("extra").hidden, false);
  p.click("tab-lock"); table(C); C.pick(0, 2); C.pick(2, 2); p.wait(3); p.click("leave");
  assert.strictEqual(p.ids.get("editor").hidden, false); assert.match(p.text("d-note"), /Do you have the jar/); assert.strictEqual(p.ids.get("extra").hidden, true); assert.ok(E.unlocked);
}
/* ---- sound, reduced motion, narrow ---- */
{
  const p = load({ reduced: true, width: 360 }), { C, E, M } = p;
  p.press("l"); p.press(" "); p.press(" "); assert.strictEqual(p.heard.length, 0, "silent until asked"); assert.strictEqual(E.tear, 0, "no glitch");
  C.setLayer("audio"); p.wait(1); assert.strictEqual(E.pulse, 0, "the rings stay still");
  assert.strictEqual(p.ids.get("view").width, 560); assert.match(p.ids.get("track").attrs.viewBox, /^0 0 608/);
  C.setLayer("visual"); C.seek(10); C.discover("screen"); assert.strictEqual(E.load, 1);
  p.click("sound"); assert.ok(p.heard.includes("start")); p.click("sound"); const n = p.heard.length; p.press("l"); assert.strictEqual(p.heard.length, n);
  C.setView("lock"); table(C); C.pick(0, 2); C.pick(2, 2); p.wait(0.1); assert.strictEqual(M.phase, "done", "the panel does not grow");
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.veil \{ animation: none/);
}
/* ---- own names only, and no requests ---- */
{
  const p = load();
  p.C.SCENE.CLUES.forEach((c) => p.C.discover(c.id)); p.C.newLock(1);
  const shown = (html.replace(/<!--[\s\S]*?-->/g, "").replace("../docs/cyberpunk-braindance.html", "") + p.written() + JSON.stringify(p.C.SCENE.CLUES) + JSON.stringify(p.C.SCENE.LINES)).toLowerCase();
  for (const w of ["cyberpunk", "braindance", "night city", "kiroshi", "arasaka", "militech", "nettech", "zetatech", "icepick", "datamine", "breach", "daemon", "quickhack", "netrunner", "judy", "yorinobu", "relic"]) assert.ok(!shown.includes(w), "the interface says " + w);
  for (const [name, src] of Object.entries({ html, css, scene, app })) assert.ok(!/https?:|@import|\bfetch\(|XMLHttpRequest|WebSocket/.test(src), name + " asks the network");
  assert.match(read("OFL.txt"), /Indian Type Foundry[\s\S]*SIL OPEN FONT LICENSE/i);
}
console.log("cyberpunk-braindance/test.js: all assertions passed");
