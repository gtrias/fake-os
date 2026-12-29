"use strict";
/* DOM-stub test for the glider: the flight is flown with the keys and the
   pointer a visitor has, without a browser and without the picture (no WebGL
   here, as on an old machine). Run: node escape-ny-glider/test.js */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert");

const HTML = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");

class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.on = {}; this.style = {}; this.hidden = false; this.textContent = ""; this.width = 0; this.height = 0; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  addEventListener(t, fn) { (this.on[t] ??= []).push(fn); }
  fire(t, e = {}) { (this.on[t] ?? []).forEach((fn) => fn({ preventDefault() {}, stopPropagation() {}, target: this, ...e })); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 673 }; }
  getContext(kind) { return kind === "2d" ? pen : null; }
}
const pen = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "createLinearGradient" ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });

function page(reduced = false) {
  const ids = new Map([...HTML.matchAll(/<(\w+)[^>]*\bid="([^"]+)"/g)].map(([, tag, id]) => [id, new El(tag)]));
  const win = new El("window");
  Object.assign(win, {
    document: { hidden: false, getElementById: (id) => { assert(ids.has(id), "no element #" + id); return ids.get(id); }, createElementNS: (_, tag) => new El(tag) },
    matchMedia: (q) => ({ matches: reduced && q.includes("reduced-motion"), addEventListener() {} }),
    requestAnimationFrame() {}, scrollTo() {}, devicePixelRatio: 1,
  });
  win.window = win;
  for (const [, src] of HTML.matchAll(/<script src="([^"]+)"/g)) new Function("window", "document", read(src))(win, win.document);
  const E = win.ESTEL;
  return {
    E, $: (id) => ids.get(id), city: win.CITY, flight: win.FLIGHT, letters: win.LETTERS,
    down: (key) => win.fire("keydown", { key, target: null }), up: (key) => win.fire("keyup", { key }),
    tap(key) { this.down(key); this.up(key); },
    aim: () => win.FLIGHT.aim(E.flight),
  };
}
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

/* A visitor who only looks at the dot: hold the key towards it, let go when it is near the cross. */
function visitor(p, stop = () => false) {
  const held = {}, want = (key, on) => { if (on && !held[key]) p.down(key); if (!on && held[key]) p.up(key); held[key] = on; };
  for (let i = 0; i < 1500 && !stop(p) && (p.E.flight.phase === "flying" || p.E.flight.phase === "ready"); i++) {
    const a = p.aim(), close = a.flat < 80;
    want("ArrowLeft", !close && a.side < -2.5); want("ArrowRight", !close && a.side > 2.5); want("ArrowUp", !close && a.rise > 2.5); want("ArrowDown", !close && a.rise < -2.5);
    p.E.step(0.1);
  }
  Object.keys(held).forEach((k) => want(k, false));
}

test("Enter goes from the island to the flight, which waits for the visitor", () => {
  const p = page();
  assert.equal(p.$("view-map").hidden, false);
  p.tap("Enter");
  assert.equal(p.$("view-flight").hidden, false); assert.equal(p.$("view-map").hidden, true);
  p.E.step(5);
  assert.equal(p.E.flight.phase, "ready"); assert.equal(p.E.flight.y, 535);
});

test("first flight: following the dot with the arrows lands on either roof", () => {
  for (const roof of [0, 1]) {
    const p = page(); p.tap("f"); if (roof) p.tap("n");
    assert.equal(p.E.flight.index, roof);
    visitor(p);
    assert.equal(p.E.flight.phase, "landed", JSON.stringify(p.E.flight.result));
    assert(p.E.flight.result.miss < 25);
    assert.equal(p.E.labels().top, "ROOF REACHED");
  }
});

test("without help the same visitor can land too, with the brake", () => {
  const p = page(); p.tap("f"); p.tap("h");
  assert.equal(p.$("help").getAttribute("aria-pressed"), "false");
  visitor(p, () => p.aim().flat < 330); p.tap("b"); visitor(p);
  assert.equal(p.E.flight.phase, "landed", JSON.stringify(p.E.flight.result));
});

test("over the roof the advice never says it is behind; past the roof it does", () => {
  for (const roof of [0, 1]) for (const help of [true, false]) {
    const p = page(); p.tap("f"); if (roof) p.tap("n"); if (!help) p.tap("h");
    const listen = () => { assert.doesNotMatch(p.E.advice(), /behind you/, `roof ${roof}, help ${help}, ${p.E.flight.time.toFixed(1)} s`); return false; };
    visitor(p, () => listen() || (!help && p.aim().flat < 330)); if (!help) { p.tap("b"); visitor(p, listen); }
    assert.equal(p.E.flight.phase, "landed", JSON.stringify(p.E.flight.result));
  }
  const p = page(); p.tap("f"); p.tap("ArrowUp"); const r = p.E.flight.roof, at = { x: r.x, y: r.h + 1, yaw: 0, pitch: -4, bank: 0, speed: 29 };
  p.E.place({ ...at, z: r.z + 8 }); assert.match(p.E.advice(), /right below you/);
  p.E.place({ ...at, y: r.h + 60, z: r.z + r.d / 2 + 40 }); assert.match(p.E.advice(), /behind you/);
});

test("a flight nobody steers fails, says so, and R flies it again", () => {
  const p = page(); p.tap("f"); p.tap("ArrowDown"); p.E.step(90);
  assert.equal(p.E.flight.phase, "crashed"); assert.equal(p.E.labels().top, "NO SIGNAL");
  assert.match(p.E.advice(), /Press R/);
  p.tap("r");
  assert.equal(p.E.flight.phase, "ready"); assert.equal(p.E.flight.y, 535);
  visitor(p); assert.equal(p.E.flight.phase, "landed");
});

test("pointer: the glider turns and dives towards the place that is held", () => {
  const p = page(); p.tap("f");
  p.$("stage").fire("pointerdown", { clientX: 300, clientY: 500, button: 0, pointerId: 1 }); p.E.step(1);
  assert.equal(p.E.flight.phase, "flying"); assert(p.E.flight.yaw < -1 && p.E.flight.bank < -5 && p.E.flight.pitch < -18);
  p.$("stage").fire("pointermove", { clientX: 1000, clientY: 100 }); const yaw = p.E.flight.yaw, pitch = p.E.flight.pitch; p.E.step(3);
  assert(p.E.flight.yaw > yaw && p.E.flight.pitch > pitch);
  p.$("stage").fire("pointerup"); p.tap("h"); p.E.step(3);
  assert(Math.abs(p.E.flight.bank) < 0.5, "the wings level when the finger lifts");
});

test("the arrow buttons on the page steer while they are held", () => {
  const p = page(); p.tap("f"); p.$("left").fire("pointerdown"); p.E.step(1);
  assert(p.E.flight.bank < -20); p.$("left").fire("pointerup"); p.tap("h"); p.E.step(3); assert(Math.abs(p.E.flight.bank) < 0.5);
});

test("height and speed follow the flight: a dive gains speed, the raised nose and the brake lose it", () => {
  const speed = (key, hold) => { const p = page(); p.tap("f"); p.tap("h"); p.tap("ArrowLeft"); hold ? p.down(key) : p.tap(key); p.E.step(4); assert(p.E.flight.y < 535); return p.E.labels().low.map((t) => Number(t.split(" ")[1])); };
  const [, dive] = speed("ArrowDown", true), [high, climb] = speed("ArrowUp", true), [, brake] = speed(" ", true), [low, plain] = speed("ArrowLeft", false);
  assert(dive > plain && climb < plain && brake < plain && high > low);
});

test("the warning counts the seconds to the wall ahead, and turning away ends it", () => {
  const p = page(); p.tap("f"); p.tap("h"); p.tap("ArrowRight");
  p.E.place({ x: -186, y: 120, z: 1330, yaw: 0, pitch: -2, bank: 0, speed: 34 });
  const read_ = () => Number(/IMPACT IN: ([\d.]+) S/.exec(p.E.labels().top)[1]);
  const first = read_(); assert(first > 4.5 && first < 6); assert.match(p.E.labels().low[0], /^GAP: \d{3}$/);
  p.E.step(1); assert(Math.abs(first - read_() - 1) < 0.15);
  p.down("ArrowRight"); p.E.step(2.2); p.up("ArrowRight"); assert.doesNotMatch(p.E.labels().top ?? "", /IMPACT/); assert.equal(p.E.flight.phase, "flying");
  const q = page(); q.tap("f"); q.tap("h"); q.tap("ArrowRight"); q.E.place({ x: -186, y: 120, z: 1450, yaw: 0, pitch: -2, bank: 0, speed: 34 }); q.E.step(4);
  assert.equal(q.E.flight.result.why, "wall");
});

test("landings can fail: too fast, too steep, one wing down, the wrong roof", () => {
  const why = (where) => { const p = page(); p.tap("f"); p.tap("h"); p.tap("ArrowDown"); p.E.place({ x: -186, z: 1515, y: 168, yaw: 0, bank: 0, pitch: -10, speed: 30, ...where }); p.E.step(1); return p.E.flight.result.why; };
  assert.equal(why({}), null); assert.equal(why({ speed: 46 }), "fast"); assert.equal(why({ pitch: -27, speed: 34 }), "steep"); assert.equal(why({ bank: 33.9, y: 164.2 }), "banked");
  const p = page(), list = p.city.buildings(), dir = [0, -0.242, 0.97];
  const b = list.find((x) => x.face !== 8 && x.base === 0 && x.h < 30 && p.city.firstHit(list, [x.x, x.h + 2, x.z - 6], dir, 30, 4)?.box === x);
  p.tap("f"); p.tap("ArrowDown"); p.E.place({ x: b.x, z: b.z - 6, y: b.h + 2, yaw: 0, pitch: -14, speed: 30 }); p.E.step(1);
  assert.equal(p.E.flight.result.why, "roof");
});

test("five views by key and by button; close to the roof the count of metres takes the title", () => {
  const p = page(); p.tap("f");
  const seen = ["2", "3", "4", "5", "1"].map((k) => { p.tap(k); return p.E.labels().top; });
  assert.deepEqual(seen, ["TAIL SIGHT", "PORT SIGHT", "STARBOARD SIGHT", "DOWN SIGHT", "NOSE SIGHT"]);
  p.$("view-down").fire("click"); assert.equal(p.E.labels().top, "DOWN SIGHT");
  p.tap("ArrowUp"); p.E.place({ x: -186, z: 1500, y: 190, yaw: 0, pitch: -8, speed: 29 });
  assert.deepEqual([...p.E.labels().count], ["TOUCH IN: 26", "METRES"]);
});

test("the picture cuts to the view below before touching, but not with reduced motion", () => {
  const cut = (reduced) => { const p = page(reduced); p.tap("f"); let seen = false; visitor(p, () => { seen ||= p.E.flight.phase === "flying" && p.E.S.cut === "down"; return false; }); assert.equal(p.E.flight.phase, "landed"); return seen; };
  assert.equal(cut(false), true); assert.equal(cut(true), false);
});

test("control room: the autopilot flies, the map draws the way, the lamps give the height in binary", () => {
  const p = page(); p.tap("c");
  assert.equal(p.E.flight.phase, "flying"); p.E.step(20);
  const trail = p.$("neonScreen").children[0].children.find((n) => n.attrs.class === "trail").attrs.d;
  assert(trail.split("L").length > 5);
  p.tap("l"); const [, m, lamps] = /Height: (\d+) m, or ([01]{11})/.exec(p.$("roomSay").textContent);
  assert.equal(parseInt(lamps, 2), Number(m)); assert.equal(Number(m), Math.round(p.E.flight.y));
  p.E.step(60); assert.equal(p.E.flight.phase, "landed");
  p.$("roof-1").fire("click"); assert.equal(p.E.flight.index, 1); assert.equal(p.$("roof-1").getAttribute("aria-pressed"), "true"); assert.equal(p.E.flight.phase, "flying");
  p.E.step(3); p.tap("f"); const y = p.E.flight.y; p.E.step(1); assert(p.E.flight.y < y, "back in the glider, the flight goes on");
});

test("pause stops the glider; the opening map pauses it too", () => {
  const p = page(); p.tap("f"); p.tap("ArrowLeft"); p.tap("p"); const y = p.E.flight.y; p.E.step(3); assert.equal(p.E.flight.y, y);
  p.tap("p"); p.E.step(1); assert(p.E.flight.y < y); p.tap("i"); const z = p.E.flight.z; p.E.step(1); assert.equal(p.E.flight.z, z);
});

test("the straight way to each marked roof is free, and every label has its letters", () => {
  const p = page(), list = p.city.buildings();
  for (const r of p.city.ROOFS) {
    const s = r.start, d = [r.x - s.x, r.h - s.y, r.z - s.z], n = Math.hypot(...d);
    const hit = p.city.firstHit(list, [s.x, s.y, s.z], d.map((v) => v / n), n + 5, 6);
    assert(hit.top && hit.box.x === r.x && hit.box.z === r.z, r.name);
  }
  for (const text of ["NOSETAILPORTSTARBOARDDOWNSIGHT", "IMPACTINGAPTOUCHMETRESHGTSPD", "ROOFREACHEDOFFNOSIGNAL-0123456789"]) for (const c of text) assert(p.letters.LIT[c], c);
});

test("nothing protected on the page, and no request to anywhere", () => {
  const all = ["index.html", "app.js", "city.js", "flight.js", "letters.js", "render.js", "style.css"].map(read).join("\n");
  assert.doesNotMatch(all.replace("docs/escape-ny-glider.html", ""), /escape from|new york|snake|plissken|hauk|manhattan|prison|containment|liberty|gullfire|police|uspf/i);
  assert.doesNotMatch(all.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ""), /https?:\/\/|fetch\(|@import|url\(/);
});

let failed = 0;
for (const [name, fn] of tests) {
  try { fn(); console.log("ok   " + name); } catch (e) { failed++; console.log("FAIL " + name + "\n     " + e.stack.split("\n").slice(0, 4).join("\n     ")); }
}
console.log(`${tests.length - failed}/${tests.length} tests pass`);
process.exit(failed ? 1 : 0);
