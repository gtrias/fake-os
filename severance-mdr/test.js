"use strict";
/* DOM-stub test for severance-mdr/app.js — plays the terminal the way a
   visitor does (keys, pointer, wheel, buttons) and reads what it writes:
   the canvas text, the status line and the state hooks. Covers the card
   index, the lens, finding a group, the drop into its box, the count, the
   100% screen, the reward, zoom and sheet panning, reduced motion and the
   narrow layout.
   Run: node severance-mdr/test.js */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert");

const here = __dirname;
const source = fs.readFileSync(path.join(here, "app.js"), "utf8");

/* one fresh page per scenario */
function boot({ width = 1280, reduced = false } = {}) {
  const wide = width > 620;
  const box = wide ? { left: 100, top: 50, width: 800, height: 620 } : { left: 10, top: 50, width: 344, height: 560 };
  let written = [];
  const context = () => new Proxy({}, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === "measureText") return (s) => ({ width: String(s).length * 20 });
      if (/^create.*Gradient$/.test(String(k))) return () => ({ addColorStop() {} });
      if (k === "fillText") return (s) => { written.push(String(s)); };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  class El {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.listeners = {}; this.attrs = {}; this.textContent = ""; this.className = ""; }
    getContext() { return (this.ctx ??= context()); }
    getBoundingClientRect() { return box; }
    setAttribute(k, v) { this.attrs[k] = v; }
    addEventListener(t, fn) { (this.listeners[t] ??= []).push(fn); }
    fire(t, e = {}) { (this.listeners[t] || []).forEach((fn) => fn({ preventDefault() {}, ...e })); }
  }
  const ids = new Map();
  const get = (id) => { if (!ids.has(id)) ids.set(id, new El(id === "screen" ? "canvas" : "button")); return ids.get(id); };
  const body = new El("body");
  const win = new El("window");
  const frames = [];
  Object.assign(win, { innerWidth: width, devicePixelRatio: 1,
    matchMedia: () => ({ matches: reduced, addEventListener() {} }) });
  const sandbox = {
    window: win,
    document: { body, getElementById: get, createElement: (t) => new El(t) },
    requestAnimationFrame: (fn) => frames.push(fn),
  };
  /* in a vm context every use of a global, Math for one, is far slower */
  vm.compileFunction(source, Object.keys(sandbox), { filename: "app.js" })(...Object.values(sandbox));
  const G = win.GARBELL, S = G.state;
  const page = {
    G, S, get, body, frames,
    key: (key, extra = {}) => win.fire("keydown", { key, target: body, ...extra }),
    /* plane units -> client pixels, through the bent glass */
    at: (x, y) => ({
      clientX: box.left + x / S.L.W * box.width,
      clientY: box.top + (y + G.bend(x, y)) / S.L.H * box.height, pointerId: 1,
    }),
    move: (x, y) => get("screen").fire("pointermove", page.at(x, y)),
    click(x, y) { get("screen").fire("pointerdown", page.at(x, y)); get("screen").fire("pointerup", page.at(x, y)); },
    drag(x0, y0, x1, y1) {
      const c = get("screen");
      c.fire("pointerdown", page.at(x0, y0));
      for (let i = 1; i <= 5; i++) c.fire("pointermove", page.at(x0 + (x1 - x0) * i / 5, y0 + (y1 - y0) * i / 5));
      c.fire("pointerup", page.at(x1, y1));
    },
    run(ms) { for (let t = 0; t < ms; t += 16) G.step(16); },
    text() { written = []; G.draw(); return written; },
    live: () => get("live").textContent,
  };
  return page;
}

/* ---- the card index: keys, wheel, drag ---- */
{
  const p = boot();
  assert.strictEqual(p.S.view, "index");
  assert.ok(p.text().includes("Siurana"), "the open card shows its file name");
  p.key("ArrowDown");
  p.key("ArrowDown");                       /* ignored while a card falls */
  p.run(500);
  assert.strictEqual(p.G.FILES[p.S.file], "Tavertet");
  assert.match(p.live(), /Tavertet/);
  p.key("ArrowUp"); p.run(500);
  p.get("screen").fire("wheel", { deltaY: -100, timeStamp: 1000 }); p.run(500);
  assert.strictEqual(p.G.FILES[p.S.file], "Rupit", "the wheel turns the cards");
  p.drag(800, 700, 800, 400); p.run(500);
  assert.strictEqual(p.G.FILES[p.S.file], "Prades", "an upward drag turns back");
  p.S.file = p.G.FILES.length - 1;
  p.key("ArrowDown"); p.run(500);
  assert.strictEqual(p.S.file, 0, "the index is a wheel: it wraps");
}

/* ---- keyboard only: from the card to 100% and back ---- */
{
  const p = boot();
  p.key("Enter");
  assert.strictEqual(p.S.view, "refine");
  let t = p.text();
  assert.ok(t.includes("Siurana") && t.includes("0% Complete"), "header of the open file");
  for (const n of ["01", "02", "03", "04", "05"]) assert.ok(t.includes(n), "box " + n);
  assert.ok(t.some((s) => /^0x[0-9A-F]{6}\s:\s0x[0-9A-F]{6}$/.test(s)), "two hexadecimal values");

  assert.match(p.live(), /File Siurana open\. 0% complete\./);
  assert.strictEqual(/Group found/.test(p.live()), p.S.groups.some((g) => g.hot), "a group under the first cursor is announced");

  /* Enter away from any group does nothing */
  p.S.cursor = { x: -1e4, y: -1e4 }; p.S.groups.forEach((g) => { g.hot = false; });
  p.key("Enter");
  assert.strictEqual(p.S.drop, null);

  p.key("n");
  const g = p.S.groups.find((q) => q.hot);
  assert.ok(g, "N reaches a group");
  assert.match(p.live(), new RegExp(`Group found: ${g.cells.length} digits`));
  const cell = g.cells[0], count = p.G.complete();
  p.key("Enter");
  assert.ok(p.S.drop, "the group is falling");
  p.key("Enter");                           /* a second Enter must not count twice */
  p.run(600);
  assert.strictEqual(p.S.lids[g.bin], 1, "its box is open");
  assert.strictEqual(p.S.bins[g.bin], 0, "nothing counted before the digits land");
  p.run(1400);
  assert.strictEqual(p.S.bins[g.bin], 34);
  assert.ok(p.G.complete() > count);
  assert.match(p.live(), new RegExp(`Box 0${g.bin + 1}: 34%`));
  assert.ok(p.text().includes("34%"), "the bar shows the figure");
  p.run(700);
  assert.strictEqual(p.S.drop, null);
  assert.strictEqual(p.S.lids[g.bin], 0, "the box closes");
  assert.ok(p.S.holes.get(cell.c + "," + cell.r), "the digits leave a hole to refill");

  let sent = 1, last = p.G.complete();
  while (p.S.view === "refine" && sent < 40) {
    p.key("n"); p.key(" "); p.run(2700);
    sent++;
    assert.ok(p.G.complete() >= last, "the count never goes back");
    assert.ok(p.S.bins.every((b) => b <= 100), "no box overflows");
    last = p.G.complete();
  }
  assert.strictEqual(sent, 15, "three groups per box finish the file");
  assert.strictEqual(p.S.view, "done");
  p.run(500);
  t = p.text();
  assert.ok(t.includes("100% Complete"));
  assert.strictEqual(t.filter((s) => s === "100%").length, 6, "five bars and the big box");
  p.key("Enter");
  assert.strictEqual(p.S.view, "reward");
  p.text(); p.run(2500);
  p.run(6500);
  assert.ok(p.text().includes("100%"), "red 100% in the sky");
  p.run(9000);
  assert.ok(!p.text().includes("100%"), "the sky ends empty");
  p.key("Enter");
  assert.strictEqual(p.S.view, "index");
  assert.ok(p.text().includes("100%"), "the finished card is marked");
  p.key("Enter");
  assert.strictEqual(p.G.complete(), 0, "a finished file can be refined again");
}

/* ---- pointer only: the lens, find, click ---- */
{
  const p = boot();
  p.click(800, 500);
  assert.strictEqual(p.S.view, "refine", "a click opens the card");
  const g = p.S.groups[0], q = g.cells[0];
  p.move(p.G.cellX(q.c), p.G.cellY(q.r));
  assert.ok(p.G.lens(q.c, q.r) > 1, "the digit under the cursor doubles");
  assert.strictEqual(p.G.lens(q.c + 3, q.r), 0, "three cells away it does not grow");
  assert.ok(Math.abs(p.S.cursor.y - p.G.cellY(q.r)) < 0.5, "the bent glass is undone");
  assert.ok(g.hot);
  p.run(300);
  assert.strictEqual(g.heat, 1, "the whole group grows");
  p.click(p.G.cellX(q.c), p.G.cellY(q.r));
  assert.ok(p.S.drop, "a click sends it");
  p.run(2600);
  assert.strictEqual(p.S.bins[g.bin], 34);
  /* a click on the header or the boxes is not a send */
  p.key("n");
  p.click(800, 210); p.click(800, 1100);
  assert.strictEqual(p.S.drop, null);
}

/* ---- the sheet: drag, edges, zoom ---- */
{
  const p = boot();
  p.key("Enter");
  const hex = () => p.text().find((s) => /^0x/.test(s));
  const before = hex(), n = p.G.digitAt(4, 4), c0 = p.S.cam.c;
  p.drag(1000, 600, 600, 600);
  assert.ok(Math.abs(p.S.cam.c - c0 - 400 / 73) < 0.2, "the sheet follows the drag");
  assert.strictEqual(p.S.drop, null, "a drag never sends a group");
  assert.notStrictEqual(hex(), before, "the coordinates follow the sheet");
  assert.strictEqual(p.G.digitAt(4, 4), n, "the digits stay where they were");
  assert.ok(p.S.groups.length > 0, "there is always a group in view");
  const c1 = p.S.cam.c;
  for (let i = 0; i < 60; i++) p.key("ArrowRight");
  assert.ok(p.S.cam.c > c1 && p.S.cursor.x <= p.S.L.x1, "the cursor pushes the sheet at the edge");
  const under = p.S.cam.c + (p.S.cursor.x - p.S.L.x0) / p.S.pitch;
  p.key("+");
  assert.strictEqual(p.S.pitch, 90);
  assert.ok(Math.abs(p.S.cam.c + (p.S.cursor.x - p.S.L.x0) / 90 - under) < 1e-9, "zoom keeps the cursor's cell");
  p.key("+");
  assert.strictEqual(p.S.pitch, 90, "closest zoom");
  p.key("-"); p.get("padOut").fire("click"); p.key("-");
  assert.strictEqual(p.S.pitch, 46.8, "widest zoom");
}

/* ---- views, progress and focus ---- */
{
  const p = boot();
  p.key("Enter"); p.key("n"); p.key("Enter"); p.run(2700);
  const pct = p.G.complete();
  p.key("Escape");
  assert.strictEqual(p.S.view, "index");
  p.key("F2");
  assert.strictEqual(p.G.complete(), pct, "coming back keeps the progress");
  p.key("Escape"); p.key("ArrowDown"); p.run(500); p.key("F2");
  assert.strictEqual(p.G.complete(), 0, "another card starts at 0%");
  p.key("F3"); assert.strictEqual(p.S.view, "done");
  p.key("F4"); assert.strictEqual(p.S.view, "reward");
  assert.strictEqual(p.get("tab-reward").attrs["aria-pressed"], "true");
  p.get("tab-index").fire("click");
  /* Enter on a focused button belongs to the button */
  p.key("Enter", { target: { tagName: "BUTTON" } });
  assert.strictEqual(p.S.view, "index");
  p.get("padOk").fire("click");
  assert.strictEqual(p.S.view, "refine", "the touch button opens the file");
  p.get("padGroup").fire("click"); p.get("padOk").fire("click");
  assert.ok(p.S.drop, "the touch buttons send a group");
}

/* ---- reduced motion: no loop, every action settles at once ---- */
{
  const p = boot({ reduced: true });
  assert.strictEqual(p.frames.length, 0, "no animation loop");
  p.key("ArrowDown");
  assert.strictEqual(p.G.FILES[p.S.file], "Tavertet");
  p.key("Enter");
  for (let i = 0; i < 15; i++) { p.key("n"); p.key("Enter"); }
  assert.strictEqual(p.S.view, "done");
  assert.ok(p.text().includes("100%"));
  p.key("Enter");
  assert.ok(p.text().includes("100%"), "the reward is one still picture");
  p.key("Enter");
  assert.strictEqual(p.S.view, "index");
}
assert.ok(boot().frames.length === 1, "with motion there is one loop");

/* ---- narrow layout: same parts, inside the tube ---- */
{
  const p = boot({ width: 360 });
  assert.strictEqual(p.S.L, p.G.NARROW);
  p.key("Enter");
  assert.ok(p.S.groups.length > 0);
  const L = p.S.L;
  assert.ok(L.boxes.every((b) => b.x > L.x0 && b.x + b.w < L.x1), "the five boxes fit");
  let sent = 0;
  while (p.S.view === "refine" && sent < 40) { p.key("n"); p.key("Enter"); p.run(2700); sent++; }
  assert.strictEqual(p.S.view, "done", "a file can be finished on a phone");
}

/* ---- the page asks nothing from the network and uses no series marks ---- */
for (const f of ["index.html", "style.css", "app.js"]) {
  const s = fs.readFileSync(path.join(here, f), "utf8");
  assert.ok(!/(?:src|href)="https?:|url\(\s*["']?https?:|@import|fetch\(/.test(s), f + " loads nothing external");
  assert.ok(!/lumon|kier/i.test(s), f + " does not use the series' marks");
}

console.log("severance-mdr/test.js: all assertions passed");
