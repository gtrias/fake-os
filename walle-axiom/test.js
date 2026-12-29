"use strict";
/* DOM-stub test for walle-axiom/app.js, same approach as wopr/test.js: no
   jsdom, the page has no build step. Covers what the visitor can do on the
   eight screens by keyboard and pointer, the rhythms taken from the dossier,
   prefers-reduced-motion, and that no protected name reaches the page.
   Run: node walle-axiom/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

class El {
  constructor(tag) {
    Object.assign(this, { tagName: tag, children: [], parentNode: null, attrs: {}, listeners: {}, hidden: false, disabled: false, _text: "" });
  }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._text = String(v); this.children = []; }
  appendChild(c) {
    if (c.parentNode) c.parentNode.children = c.parentNode.children.filter((x) => x !== c);
    this.children.push(c);
    c.parentNode = this;
    return c;
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1100, height: 460 }; }
  focus() { this.focused = true; }
  closest() { return this.tagName === "button" || this.attrs.role === "button" ? this : null; }
  /* fires on this node and climbs, as in a browser */
  fire(type, more = {}) {
    if (this.disabled && type === "click") return;
    let stopped = false;
    const event = { target: this, preventDefault() {}, stopPropagation() { stopped = true; }, ...more };
    for (let n = this; n && !stopped; n = n.parentNode) (n.listeners[type] || []).forEach((fn) => fn(event));
  }
  all(test, out = []) {
    if (test(this)) out.push(this);
    this.children.forEach((c) => c.all(test, out));
    return out;
  }
  named(label) { return this.all((n) => n.attrs["aria-label"] === label)[0]; }
}

/* One page per call, with its own clock at 50 frames per second. */
function open({ reduced = false } = {}) {
  const ids = new Map();
  const byId = (id) => {
    if (!ids.has(id)) ids.set(id, new El("div"));
    return ids.get(id);
  };
  let now = 0, waiting = null;
  const window = {
    listeners: {},
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    matchMedia: () => ({ matches: reduced }),
    requestAnimationFrame(fn) { assert.strictEqual(waiting, null, "only one frame is pending"); waiting = fn; },
  };
  const context = vm.createContext({
    window, console,
    document: { getElementById: byId, createElement: (t) => new El(t), createElementNS: (_, t) => new El(t) },
  });
  for (const file of ["shapes.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, file), "utf8"), context, { filename: file });
  return {
    app: window.BALANDRA, $: byId, context,
    press(key, target = new El("body")) { window.listeners.keydown.forEach((fn) => fn({ key, target, preventDefault() {} })); },
    pass(ms) {
      for (const end = now + ms; now < end;) {
        now += 20;
        const fn = waiting;
        waiting = null;
        if (fn) fn(now);
      }
    },
    busy: () => waiting !== null,
  };
}
const shown = (n) => n.getAttribute("display") !== "none";

/* ---- navigation: F1-F4, F6-F9 (F5 stays with the browser), tabs, arrows ---- */
{
  const p = open();
  assert.strictEqual(p.app.view, "bridge");
  for (const [key, id] of [["F2", "helm"], ["F3", "boat"], ["F4", "chair"], ["F6", "jump"], ["F7", "visor"], ["F8", "probe"], ["F9", "gauge"], ["F1", "bridge"]]) {
    p.press(key);
    assert.strictEqual(p.app.view, id);
    assert.ok(!p.$("view-" + id).hidden);
  }
  p.press("F5");
  assert.strictEqual(p.app.view, "bridge", "F5 is not taken");
  p.$("tabs").children[1].fire("click");
  assert.strictEqual(p.app.view, "helm");
  p.$("tabs").children[1].fire("keydown", { key: "ArrowRight" });
  assert.strictEqual(p.app.view, "boat");
  assert.ok(p.$("tabs").children[2].focused);
}

/* ---- F1 bridge: the round of the systems, and the probes ---- */
{
  const p = open();
  p.press("ArrowRight");
  assert.match(p.$("bridgeSay").textContent, /Checking: deep pool level/);
  p.pass(1000);
  assert.match(p.$("bridgeSay").textContent, /Deep pool level: no change/);
  assert.ok(!p.busy(), "nothing runs once the check is over");
  p.press("ArrowLeft");
  p.press("ArrowLeft");
  assert.strictEqual(p.app.bridge.system, 4, "the round wraps");
  p.$("bridgeStatus").named("Ask for the next system").fire("click");
  assert.strictEqual(p.app.bridge.system, 0);
  p.$("bridgeProbes").named("Probe 3").fire("keydown", { key: "Enter" });
  assert.match(p.$("bridgeSay").textContent, /Probe 3 is home/);
  for (let i = 0; i < 4; i++) p.press("c");
  assert.match(p.$("bridgeSay").textContent, /All five/);
}

/* ---- F2 helm: three upper keys go dark in manual, as in the frame ---- */
{
  const p = open();
  p.press("F2");
  const dark = () => p.app.helm.keys.map(({ face }) => face.getAttribute("fill").startsWith("url") ? "on" : "off").join(" ");
  assert.strictEqual(dark(), "on on on on on on on on");
  p.$("helmScreen").named("Switch between manual and auto").fire("click");
  assert.strictEqual(p.app.helm.mode, "manual");
  assert.strictEqual(dark(), "off off off on on on on on");
  p.$("helmScreen").named("Anchor key").fire("click");
  assert.match(p.$("helmSay").textContent, /dark while/);
  p.press("ArrowDown");
  assert.strictEqual(p.app.helm.mode, "auto");
  p.press(" ");
  assert.strictEqual(p.app.helm.mode, "manual");
  p.press(" ", p.$("helmScreen").named("Anchor key"));
  assert.strictEqual(p.app.helm.mode, "manual", "Space on a focused key belongs to that key");
}

/* ---- F3 lifeboat: the red button does not stop the count ---- */
{
  const p = open();
  p.press("F3");
  const b = p.app.boat;
  assert.ok(!shown(b.leftOn) && !shown(b.rightOn), "plain sectors until armed");
  p.press(" ");
  assert.match(p.$("boatSay").textContent, /Nothing to push/);
  p.press("s");
  assert.ok(b.armed && shown(b.leftOn) && p.$("boatArm").disabled);
  p.pass(3100);
  assert.strictEqual(b.left, 17);
  p.$("boatScreen").named("Red button").fire("click");
  assert.match(p.$("boatSay").textContent, /count goes on/);
  p.pass(2000);
  assert.strictEqual(b.left, 15);
  const tile = b.tiles[5], was = tile.lit;
  tile.node.fire("click");
  assert.notStrictEqual(tile.lit, was, "tiles toggle by pointer");
  p.press("l");
  assert.ok(!b.lock);
  p.pass(15200);
  assert.ok(!b.armed && b.over > 0, "dark at zero");
  p.pass(2600);
  assert.ok(b.over <= 0 && !p.$("boatArm").disabled && b.lock, "and then it resets");
  assert.strictEqual(tile.lit, tile.start);
}
{
  const p = open();
  p.press("F3");
  p.press("s");
  p.pass(1500);
  p.press("F1");
  p.pass(5000);
  p.press("F3");
  assert.strictEqual(p.app.boat.left, 19, "the count waits while another screen is open");
  p.press("r");
  assert.ok(!p.app.boat.armed);
}

/* ---- F4 chair: call, new colour, fold ---- */
{
  const p = open();
  p.press("F4");
  const c = p.app.chair;
  p.$("chairScreen").named("Call Berta").fire("click");
  assert.ok(c.call === 2 && shown(c.talk) && !shown(c.page));
  p.press("h");
  assert.ok(c.call === -1 && shown(c.page));
  p.press("o");
  p.pass(160);
  assert.ok(c.coral > 0 && c.coral < 1, "the colour climbs");
  p.pass(400);
  assert.strictEqual(c.coral, 1);
  p.press(" ");
  p.pass(380);
  assert.strictEqual(c.on, 0, "gone in about a third of a second");
  assert.ok(!shown(c.all));
  p.press("1");
  assert.strictEqual(c.call, -1, "no calls with the screen off");
  p.press(" ");
  p.pass(400);
  assert.strictEqual(c.on, 1);
}

/* ---- F6 jump ---- */
{
  const p = open();
  p.press("F6");
  const j = p.app.jump;
  const ticks = () => j.ticks.filter(shown).length;
  assert.strictEqual(ticks(), 22, "a quarter of the ring at ten seconds");
  j.mark.parentNode.fire("click", { clientX: 499.5 + 40, clientY: 293.5 - 79 + 30 });
  assert.deepStrictEqual([j.x, j.y].map(Math.round), [40, 30]);
  p.press("ArrowRight");
  assert.strictEqual(Math.round(j.x), 48);
  for (let i = 0; i < 40; i++) p.press("ArrowRight");
  assert.ok(Math.hypot(j.x, j.y) <= 112.01, "the mark stays on the globe");
  p.press(" ");
  p.pass(4100);
  assert.strictEqual(j.left, 6);
  p.press(" ");
  p.pass(3000);
  assert.strictEqual(j.left, 6, "held");
  p.press(" ");
  p.pass(6200);
  assert.ok(j.left === 0 && j.gone > 0 && ticks() === 0);
  p.pass(2600);
  assert.match(p.$("jumpSay").textContent, /Home/);
  p.press(" ");
  assert.ok(j.running && j.left === 10, "starting again sets the clock");
}

/* ---- F7 visor ---- */
{
  const p = open();
  p.press("F7");
  const v = p.app.visor;
  assert.ok(!shown(v.read), "no focus readouts by day, as at 0:39:25");
  p.press("ArrowLeft"); p.press("ArrowLeft"); p.press("ArrowLeft");
  p.pass(1000);
  assert.strictEqual(v.view, 353, "turns through north the short way");
  p.press("3");
  assert.strictEqual(v.power, 3, "three cells lit, as at 0:09:27");
  p.pass(1000);
  assert.strictEqual(v.power, 4);
  p.pass(6600);
  assert.strictEqual(v.power, 11);
  p.press("+");
  assert.strictEqual(v.zoom, 1.5);
  for (let i = 0; i < 20; i++) p.press("ArrowUp");
  assert.strictEqual(v.zoom, 16);
  for (let i = 0; i < 20; i++) p.press("-");
  assert.strictEqual(v.zoom, 1);
  p.press("a");
  assert.ok(shown(v.warn));
  p.$("visorScreen").named("rest mode").fire("click");
  assert.strictEqual(v.mode, "rest");
}

/* ---- F8 scanner: 2.64 s, as measured in the dossier ---- */
{
  const p = open();
  p.press("F8");
  const s = p.app.scan;
  s.svg.fire("pointerdown", { clientX: 900, clientY: 120 });
  assert.ok(s.t < 0, "nothing to scan there");
  s.svg.fire("pointerdown", { clientX: 543, clientY: 345 - 78 });
  p.pass(700);
  assert.ok(!shown(s.frame) && shown(s.aim));
  p.pass(200);
  assert.ok(shown(s.frame) && !shown(s.result), "window at 0.77 s");
  p.pass(700);
  assert.ok(shown(s.result), "disc from 1.44 s");
  p.pass(1100);
  assert.strictEqual(s.t, 2640);
  assert.match(p.$("probeSay").textContent, /Match/);
  p.press("r");
  p.press("Enter");
  assert.strictEqual(s.t, 0, "the keyboard aims by itself");
}

/* ---- F9 gauge: the rhythm of the bars ---- */
{
  const p = open();
  p.press("F9");
  const g = p.app.gauge;
  p.press("d");
  p.pass(2600);
  assert.ok(g.level === 0 && shown(g.low), "warning when empty");
  p.press(" ");
  const steps = [];
  for (let t = 0; t < 4000; t += 20) { const was = g.level; p.pass(20); if (g.level !== was) steps.push(t + 20); }
  assert.strictEqual(steps.length, 10);
  [750, 1600, 2500, 2750, 2875, 3000, 3125, 3250, 3375, 3500].forEach((at, i) => assert.ok(Math.abs(steps[i] - at) <= 45, `bar ${i + 1} at ${steps[i]}`));
  assert.ok(!shown(g.low) && p.$("gaugeCharge").disabled && !p.busy());
}

/* ---- reduced motion: same results, without the movement ---- */
{
  const p = open({ reduced: true });
  p.press("ArrowRight");
  assert.match(p.$("bridgeSay").textContent, /no change/);
  p.press("F4"); p.press("o"); p.press(" ");
  assert.ok(p.app.chair.coral === 1 && p.app.chair.on === 0);
  p.press("F8"); p.press("Enter");
  assert.strictEqual(p.app.scan.t, 2640);
  p.press("F7"); p.press("ArrowRight");
  assert.strictEqual(p.app.visor.view, 53);
  p.press("F3");
  p.pass(100);
  assert.ok(!p.busy(), "the plotting beam is still");
  assert.match(fs.readFileSync(path.join(__dirname, "style.css"), "utf8"), /prefers-reduced-motion: reduce\) \{\s*\.beat \{ animation: none/);
}

/* ---- sound is off until asked for ---- */
assert.ok(!open().app.sound.on && open().app.sound.ctx === null);

/* ---- a homage: none of the protected names on the page ---- */
{
  const p = open();
  const lines = new Set();
  const { lettering } = p.context;
  p.context.lettering = (text, ...more) => { lines.add(text); return lettering(text, ...more); };
  ["F2", "F3", "F4", "F6", "F7", "F8", "F9", "F1"].forEach((k) => p.press(k));
  p.press("F4"); p.press("o");
  const drawn = [...lines].join("\n");
  assert.ok(lines.has("AUTO HELM"), "the lettering is being listened to");
  const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "").replace("../docs/walle-axiom.html", "").replace(/WALL·E \(2008\)/g, ""); // the address of its sheet is no text
  const labels = [];
  for (const id of ["bridgeStatus", "bridgeProbes", "helmScreen", "boatScreen", "chairScreen", "jumpScreen", "visorScreen", "probeScreen", "gaugeScreen"]) p.$(id).all((n) => n.attrs["aria-label"] && labels.push(n.attrs["aria-label"]));
  for (const text of [drawn, html, labels.join("\n")]) assert.doesNotMatch(text, /wall.?e\b|\beve\b|axiom\b(?!\/)|buy ?n|\bbnl\b|pixar|disney|a113|directive|mccrea|self-destruct|solar charge/i);
}

console.log("walle-axiom: all tests passed");
