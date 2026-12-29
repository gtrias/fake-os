"use strict";
/* MASOVER: the solids, the rules, the story from end to end, the measured times, the page on a stand-in for the browser,
   and what must not be in the files. The page is used in Chrome, by keyboard and by finger, in capture.js.
   Run: node observation-sam/test.js */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const { V, M, Mesh, shape } = require("./solid.js"), Station = require("./station.js"), Body = require("./body.js"), Core = require("./core.js"), View = require("./view.js"), read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const pass = (G, s, each) => { for (let i = 0; i < s * 30; i++) { G.step(1 / 30); each?.(G); } }, kinds = (G) => G.events.splice(0).map((e) => e.kind);

/* ---- the solids: whole, and with their faces outside ---- */
{
  const check = (name, m) => { let bad = 0; for (const x of m.v) if (!Number.isFinite(x)) bad++; for (let i = 0; i < m.i.length; i += 3) { const p = [0, 1, 2].map((k) => m.v.slice(m.i[i + k] * 8, m.i[i + k] * 8 + 3)), n = m.v.slice(m.i[i] * 8 + 3, m.i[i] * 8 + 6), c = V.cross(V.sub(p[1], p[0]), V.sub(p[2], p[0])); if (V.dot(c, n) < -1e-7) bad++; } assert.ok(bad < m.i.length / 3 * .015, `${name}: ${bad} broken faces of ${m.i.length / 3}`); };
  const all = Station.build(); for (const [k, m] of Object.entries(all)) check(k, m); const she = Body.build(); check("body", she); assert.deepStrictEqual([...new Set(she.b.filter((_, i) => i % 4 === 3))].sort(), [0, 1, 2, 3, 4, 5], "suit, gloves, boots, collar, skin, hair");
  const hole = new Mesh().loft(shape.circle(1), 1, shape.circle(1), 0); assert.ok(V.dot(hole.v.slice(3, 5).concat(0), hole.v.slice(0, 2).concat(0)) < 0, "a loft is seen from inside");
  const m = M.eye([1, 2, 3], .4, -.2, .1), p = M.at(M.back(m), M.at(m, [5, 6, 7])); assert.ok(V.len(V.sub(p, [5, 6, 7])) < 1e-9); const [y, x] = M.aim([0, 0, 0], [3, 2, -4]), f = M.way(M.eye([0, 0, 0], y, x), [0, 0, -1]); assert.ok(V.len(V.sub(f, V.unit([3, 2, -4]))) < 1e-9, "a camera looks where it is aimed");
  const G = Core.create({ calm: true }), head = (l) => { G.her.look = l; return M.at(View.her(G)[Body.NAMES.head], [0, 1.65, 0]); }; for (const l of [0, 1]) assert.ok(V.len(V.sub(head(l), Core.LINK.headset.at)) < .3, "the mark of the headset is on her head");
}
/* ---- the measured signal ---- */
{
  assert.strictEqual(Core.LEAN.length, 33); assert.strictEqual(Core.ROLL.length, 33); assert.ok(Math.abs(Core.T.signal - 1.1) < 1e-9, "56.63 to 57.73 on the trailer"); assert.strictEqual(Core.ROLL.filter(Boolean).length, 11, "it rolls for 11 pictures"); assert.ok(Core.ROLL.slice(0, 15).every((r) => !r));
  const G = Core.create(); G.connect("hatch1"); assert.strictEqual(G.signal, 0); pass(G, 1); assert.ok(G.signal !== null); pass(G, .2); assert.strictEqual(G.signal, null); const see = (calm, t) => { const g = Core.create({ calm }); g.connect("hatch1"); g.signal = t; return View.see(g).post; }; assert.ok(see(false, .55).roll > .2 && see(false, .22).slant > .02); assert.ok(!see(true, .55).roll && !see(true, .22).slant, "with reduced motion it stands still");
}
/* ---- a camera: turn, zoom, angles, places ---- */
{
  const G = Core.create(); assert.strictEqual(G.focus().id, "hatch1", "the first thing to do is in the middle at the start"); G.turn(9, 9); const c = G.cam(); assert.deepStrictEqual([G.aim[0].yaw, G.aim[0].pitch], c.turn, "it stops at its limits"); G.zoom(5); assert.strictEqual(G.aim[0].zoom, 1); assert.ok(Math.abs(G.eye().fov - c.fov[1]) < 1e-9); G.zoom(-9); assert.strictEqual(G.aim[0].zoom, 0); assert.strictEqual(G.focus(), null);
  assert.ok(G.angle("B") && G.cam().letter === "B"); assert.ok(!G.angle("C") && !G.hasAngle("D"), "two cameras here"); G.next(); assert.strictEqual(G.cam().letter, "A"); kinds(G); for (const p of ["TAL", "MOL", "OUT"]) assert.ok(!G.go(p), `${p} is not known yet`); assert.deepStrictEqual(kinds(G), ["no", "no", "no"]);
  G.connect("panel"); assert.ok(G.lamp < 1); G.connect("panel"); assert.strictEqual(G.lamp, 1); assert.ok(!G.has("hatch1"));
}
/* ---- Enter does the next thing, but never against the visitor's hand ---- */
{
  const G = Core.create(); G.turn(-.5, 0); assert.strictEqual(G.focus(), null); G.act(); assert.ok(G.glide, "it turns to the hatch"); pass(G, 1); assert.strictEqual(G.focus().id, "hatch1"); const [a, l] = [G.aim[0], Core.LINK.panel], [y, x] = M.aim(G.cam().p, l.at); G.turn(y - G.cam().yaw - a.yaw, x - G.cam().pitch - a.pitch); G.zoom(.6); assert.strictEqual(G.focus().id, "panel"); G.act(); assert.ok(G.lamp < 1, "what the visitor aims at is connected, also when it is not the goal"); G.act(); assert.ok(G.lamp < 1 && G.glide, "and then Enter goes on");
}
/* ---- the probe: walls, shut hatches, the desk and Nerea are solid ---- */
{
  const G = Core.create(); G.jump("probe"); assert.strictEqual(G.scene, "probe"); Object.assign(G.probe, { yaw: 0, pitch: 0 }); G.push = [0, 0, 1]; let hit = false; pass(G, 12, () => { hit ||= G.events.splice(0).some((e) => e.kind === "bump"); }); assert.ok(hit && G.probeRoom() === "TAL", "it does not go through HATCH 2");
  const r = require("./solid.js").luck(7); G.done.hatch2 = true; for (let i = 0; i < 400; i++) { G.push = [r() * 2 - 1, r() * 2 - 1, r() * 2 - .7]; G.spin = [r() * 2 - 1, r() * 2 - 1, r() - .5]; pass(G, .4); const [x, y, z] = G.probe.p; assert.ok(Math.abs(x) < 1.4 && Math.abs(y) < 1.1 && z < 2.8 && z > -17.8, `the probe is outside: ${G.probe.p}`); assert.ok(Math.abs(G.probe.pitch) <= 1.3); }
}
/* ---- the clamp ---- */
{
  const G = Core.create(); G.jump("clamp"); const h = () => G.hooks; assert.strictEqual(h().left, 60); G.pick(5); G.act(); assert.ok(h().left < 58, "a hook without a mark costs 3 seconds"); const order = [];
  while (!h().over) { G.step(1 / 30); if (h().mark !== null) { order.push(h().mark); G.pick(h().mark); G.act(); } } assert.deepStrictEqual(order, Core.ORDER, "always the hook across"); assert.ok(G.has("free") && h().open.every(Boolean)); pass(G, 8); assert.ok(G.has("end") && G.scene === "out" && G.ferry > 0 && G.her.place === "ferry"); assert.ok(Math.hypot(G.seen(Station.far([Station.CLAMP + G.ferry + 2, 0, 0])).x, 0) < .8, "the last camera looks at the ferry"); assert.strictEqual(View.her(G), null);
  const L = Core.create(); L.jump("clamp"); pass(L, 61); assert.ok(L.hooks.over && !L.has("free") && L.hooks.left === 0); L.act(); assert.ok(!L.hooks.over && L.hooks.left === 60, "out of time: it can be tried again"); const m = Core.create(); m.jump("clamp"); pass(m, 1.4); const first = m.hooks.mark; pass(m, 6.2); assert.notStrictEqual(m.hooks.mark, first, "a mark moves on after 6 seconds"); m.pick(-1); assert.strictEqual(m.hooks.pick, 7);
}
/* ---- the whole story, with Enter alone but for the hooks; every screen on the way can be drawn ---- */
{
  const G = Core.create(), seen = new Set(), done = []; let n = 0; for (; n < 60 * 300 && !G.has("end"); n++) { G.step(1 / 60); if (n % 9 === 0) { seen.add(G.scene); const v = View.see(G); for (const w of v.views) for (const k of [...w.eye, w.fov, ...(w.body ?? []).flat()]) assert.ok(Number.isFinite(k)); assert.ok(v.views.every((w) => w.lights.length <= 8), "eight lights at most"); } for (const e of G.events.splice(0)) if (e.kind === "goal") done.push(e.id); if (n % 60 === 30) { if (G.scene === "clamp" && G.hooks.mark !== null) G.pick(G.hooks.mark); G.act(); } }
  assert.deepStrictEqual(done, Core.GOALS.map((g) => g.id), "every step once, in order"); assert.deepStrictEqual([...seen].sort(), ["cam", "clamp", "out", "probe", "tape"]); assert.ok(n / 60 < 120, `${n / 60} s`); for (const p of ["NUS", "TAL", "MOL", "OUT"]) assert.ok(G.go(p), "at the end every place is open"); G.act(); assert.ok(G.has("end"));
  for (const s of ["cam", "tape", "probe", "signal", "out", "clamp"]) for (const g of [G, Core.create()]) { g.jump(s); pass(g, 3); g.act(); pass(g, 3); g.leave(); View.see(g); }
}

/* ---- the page, on a stand-in for the browser ---- */
const html = read("index.html"), focusable = [...html.matchAll(/<(a|button|div|summary)\b([^>]*)>/g)].filter(([, t, a]) => (t === "a" && /href/.test(a)) || t === "button" || t === "summary" || /tabindex="0"/.test(a)).map(([all, , a]) => ({ id: /id="([^"]*)"/.exec(a)?.[1] ?? "", bar: html.indexOf(all) < html.indexOf("</nav>") }));
{
  const nodes = new Map(), listeners = {}; let active = null;
  class Node { constructor(tag = "div", id = "") { Object.assign(this, { tagName: tag.toUpperCase(), id, dataset: {}, attrs: {}, on: {}, kids: [], hidden: false, textContent: "", style: { setProperty() {} }, classList: { toggle() {} } }); } setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } addEventListener(k, f) { (this.on[k] ??= []).push(f); } append(...k) { this.kids.push(...k); } replaceChildren(...k) { this.kids = k; this.textContent = k.map((x) => x.textContent ?? x).join(" "); } focus() { active = this; } closest(q) { return q.includes(".site-bar") && this.bar ? this : null; } contains(x) { return x === this || this.kids.includes(x); } querySelector() { return new Node(); } getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 547 }; } get clientWidth() { return 1200; } get clientHeight() { return 547; } setPointerCapture() {} click() { for (const f of this.on.click ?? []) f({ target: this, detail: 0 }); } getContext() { return new Proxy({ canvas: this }, { get: (t, k) => k in t ? t[k] : () => {}, set: () => true }); } }
  for (const m of html.matchAll(/<(\w+)\b[^>]*\bid="([^"]+)"/g)) nodes.set(m[2], new Node(m[1], m[2])); nodes.get("sound").bar = true; const made = []; const buttons = [...html.matchAll(/<button\b([^>]*)>/g)].map(([, a]) => { const id = /id="([^"]*)"/.exec(a)?.[1], b = id ? nodes.get(id) : new Node("button"); for (const [, k, v] of a.matchAll(/data-([\w-]+)="([^"]*)"/g)) b.dataset[k] = v; return b; });
  const box = { console, Math, JSON, Object, Array, Map, Set, Number, String, Promise, performance: { now: () => 0 }, innerWidth: 1200, devicePixelRatio: 1, setTimeout: (f) => { f?.(); }, requestAnimationFrame() {}, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener: (k, f) => (listeners[k] ??= []).push(f), Solid: require("./solid.js"), Pictures: { NAMES: [], paint: async () => [] }, Station, Body: { solids: () => ({}) }, Core, View, Hud: { draw() {}, hookAt: () => null, angleAt: () => null }, Engine: { make: () => ({ add() {}, pictures() {}, draw() {}, resize() {} }) }, Flat: {}, Sound: { on(v) { box.heard = v; }, play() {} } }; box.window = box;
  box.document = { hidden: false, fonts: { load: async () => [] }, getElementById: (id) => nodes.get(id), querySelectorAll: (q) => [...buttons, ...made].filter((b) => { const k = /^\[data-([\w]+)\]$/.exec(q)?.[1]; return k && k in b.dataset; }), createElement: (t) => { const n = new Node(t); if (t === "button") made.push(n); return n; }, get activeElement() { return active; } };
  vm.runInNewContext(read("app.js"), box); const X = box.MASOVER, key = (k) => { const e = { key: k, preventDefault() { e.stopped = true; } }; if (active.tagName === "BUTTON" && k === "Enter") active.click(); for (const f of listeners.keydown) f(e); return e; };
  (async () => {
    /* a fresh visit: no click before */
    assert.strictEqual(box.document.activeElement.id, "screen", "the picture has the keyboard at once"); assert.ok(!focusable.find((f) => f.id === "screen").bar); const next = focusable[focusable.findIndex((f) => f.id === "screen") + 1]; assert.strictEqual(next.id, "act", "the first Tab goes to the main button"); assert.ok(!next.bar, "and not to the bar");
    key("Enter"); await X.started; assert.ok(X.G.has("hatch1"), "an Enter before the start is kept, and connects to the hatch"); X.step(.03); assert.match(nodes.get("goal-text").textContent, /workshop/); active = nodes.get("act"); for (let i = 0; i < 150; i++) X.step(1 / 30); assert.strictEqual(X.G.cam().id, "TAL-02"); assert.match(nodes.get("words").textContent, /TAL-02/); key("Enter"); for (let i = 0; i < 40; i++) X.step(1 / 30); assert.strictEqual(nodes.get("act-text").textContent, "Connect: LAPTOP"); key("Enter"); assert.strictEqual(X.G.scene, "tape"); key("Escape"); assert.strictEqual(X.G.scene, "cam");
    const yaw = X.G.aim[X.G.at].yaw; key("ArrowRight"); X.step(.1); for (const f of listeners.keyup) f({ key: "ArrowRight" }); assert.ok(X.G.aim[X.G.at].yaw < yaw); const after = X.G.aim[X.G.at].yaw; X.step(.1); assert.strictEqual(X.G.aim[X.G.at].yaw, after, "it stops with the key"); key("b"); assert.strictEqual(X.G.cam().letter, "B"); assert.ok(!key("PageDown").stopped, "other keys keep their use");
    active = nodes.get("sound"); assert.ok(!key("ArrowLeft").stopped, "on the bar the keys belong to the bar"); assert.strictEqual(box.heard, undefined, "sound is off"); assert.match(html, /id="sound" aria-pressed="false"/); nodes.get("sound").click(); assert.strictEqual(box.heard, true);
    buttons.find((b) => b.dataset.jump === "clamp").click(); assert.strictEqual(X.G.scene, "clamp"); active = nodes.get("screen"); key("4"); assert.strictEqual(X.G.hooks.pick, 3); key("ArrowRight"); assert.strictEqual(X.G.hooks.pick, 4); X.G.hooks.mark = 4; key("Enter"); assert.ok(X.G.hooks.open[4]); nodes.get("again").click(); assert.ok(!X.G.has("hatch1"), "start again");

    /* ---- what must not be here ---- */
    const files = fs.readdirSync(__dirname).filter((f) => /\.(js|html|css)$/.test(f) && f !== "test.js"), text = files.map((f) => read(f).replace(/observation-sam/g, "")).join("\n");
    for (const w of ["observation", "sam", "samos", "no code", "screen burn", "devolver", "stories untold", "emma", "fisher", "bring her", "saturn", "eas", "eus", "ru-0", "sen 1900", "19.01.20.21.18.14", "clamp detachment", "detachment sequence", "trigger hook"]) assert.ok(!new RegExp(`\\b${w.replace(/\./g, "\\.")}`, "i").test(text.replace(/\bsame|\bsample\w*|\beas(y|es|e)\w*/gi, "")), `"${w}" is in the files`);
    assert.ok(!/https?:\/\//.test(text), "no address of another site"); assert.ok(!/refs\/|compare\//.test(text), "no frame of the game"); assert.match(html, /<nav class="site-bar"/); assert.match(read("app.js"), /prefers-reduced-motion/);
    console.log("observation-sam: all tests pass");
  })().catch((e) => { console.error(e); process.exit(1); });
}
