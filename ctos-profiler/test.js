"use strict";
/* Test for ctos-profiler (LAMPLIGHTER). First the rules without a page: walks, sight, the wires, the evening from beginning to end,
   the card at the end, and names that must stay out. Then the page in headless Chrome: a fresh visit by keyboard, the card's
   decoding against the measured half second, jumps, the whole evening by keys and by pointer, 360 px, reduced motion, console.
   Run: node ctos-profiler/test.js            (rules only: --rules) */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert");
const Q = require("./square.js"), T = require("./texts.js"), GAME = require("./game.js");
const passed = (what) => console.log("ok   " + what);

/* ---- people and places ---- */
assert.equal(T.people.length, 30); assert.equal(new Set(T.people.map((p) => p.id)).size, 30); assert.equal(new Set(T.people.map((p) => p.fact)).size, 30);
for (const p of T.people) assert.ok(p.fact.length <= 48 && (p.note || p.id === "wray"), p.id);
const solid = [["fountain", Q.FOUNTAIN[0], Q.FOUNTAIN[1], 4.2], ["kiosk", Q.KIOSK[0], Q.KIOSK[1], 2.1], ["telephone", ...Q.PHONE, .55], ["stall", ...Q.STALL, 1.2], ...Q.TREES.map((t) => ["tree", t[0], t[1], .4]), ...Q.LAMPS.map((l) => ["lamp", l[0], l[1], .3])];
const clear = (who, q) => { for (const [name, x, y, r] of solid) assert.ok(Math.hypot(q.x - x, q.y - y) > r, `${who} walks through the ${name} at ${q.x.toFixed(1)}, ${q.y.toFixed(1)}`); };
for (const p of T.people) if (!p.sits) { const w = Q.walk(p); for (let t = 0; t < (w.time || 1); t += .1) clear(p.id, Q.place(w, t)); }
assert.deepEqual(T.people.filter((p) => !(p.age >= 18)).map((p) => p.name), [], "nobody with a card is under 18");
for (const c of T.children) { assert.ok(!c.name && !c.fact && !c.open && !T.people.some((p) => p.id === c.id)); for (let t = 0; t < 200; t += .1) clear(c.id, Q.place(Q.walk(c), t)); }
passed("nobody with a card is under 18, and a child has no name, card or phone");
passed("thirty walkers, each with a fact of their own, and nobody walks through a tree");
for (const id of ["phone", "lamp"]) assert.ok(!Q.hidden(Q.start(5), Q.THINGS[id]) && Q.project(Q.start(5), 1600, 900, Q.THINGS[id])[2] > 0, id);
{ const all = new Set(); for (let t = 0; t < 120; t += 2) for (let c = 0; c < 7; c++) for (const p of T.people) { const q = GAMEwhere(p, t), [x, y, z] = Q.project(Q.start(c), 1600, 900, [q.x, q.y, 1.6]); if (z > 1 && z < 60 && x > 0 && x < 1600 && y > 0 && y < 900 && !Q.hidden(Q.start(c), [q.x, q.y, 1.6])) all.add(p.id); } assert.equal(all.size, 30, "never seen: " + T.people.filter((p) => !all.has(p.id)).map((p) => p.id)); }
function GAMEwhere(p, t) { const g = GAMEwhere.g ||= GAME(Q, T); g.G.t = t; return g.where(p); }
passed("in two minutes every one of them passes before some camera");

/* ---- the wires: not solved at the start, and with a solution ---- */
const start = Q.NET.pieces.map((p) => p.turn || 0); assert.ok(!Q.flow(start).open);
const seen = new Map([[start.join(""), []]]), queue = [start]; let answer = null;
while (queue.length && !answer) { const now = queue.shift(), way = seen.get(now.join("")); if (Q.flow(now).open) { answer = way; break; } Q.NET.pieces.forEach((p, i) => { if (p.turn == null) return; const n = [...now]; n[i] = (n[i] + 1) % 4; if (!seen.has(n.join(""))) { seen.set(n.join(""), [...way, i]); queue.push(n); } }); }
assert.ok(answer && answer.length >= 4 && answer.length <= 14, "turns needed: " + answer?.length); { const now = [...start]; let n = 0; for (let h; (h = Q.next(now)); n++) { assert.ok(h.q >= 1 && h.q <= 3 && Q.NET.pieces[h.i].turn != null && n < 20); now[h.i] = (now[h.i] + 1) % 4; } assert.ok(Q.flow(now).open); assert.equal(n, answer.length, "the hints show the shortest way"); }
passed(`the wires have an answer of ${answer.length} quarter turns`);

/* ---- an evening ---- */
{
  const g = GAME(Q, T), { G } = g; assert.equal(g.task().id, "who"); assert.equal(g.act("phone"), "shut"); assert.equal(g.act("lamp"), "shut"); assert.deepEqual(G.trips, {}, "the shut side does nothing");
  assert.equal(g.read("wray"), null); g.look("edda"); assert.match(g.read("edda"), /blue scarf/); assert.equal(g.task().id, "father"); assert.match(g.read("edda"), /under a light/); g.look("wray"); assert.equal(g.task().id, "wires");
  assert.equal(g.act("cabinet"), "net"); assert.ok(!g.unlock()); for (const i of answer) g.turn(i); assert.ok(g.unlock()); assert.equal(g.task().id, "bring"); assert.ok(!g.turn(1), "an open lock stays open");
  for (const first of ["phone", "lamp"]) for (let t0 = 0; t0 < 70; t0 += 2.3) {
    const h = GAME(Q, T); h.G.open = true; h.G.t = t0; h.act(first); h.G.t += 3; h.act(first === "phone" ? "lamp" : "phone"); let n = 0; for (; !(h.there("wray") && h.there("edda")); n++) { h.G.t += .1; assert.ok(n < 600, "they meet within a minute"); for (const id of ["wray", "edda"]) if (!h.there(id)) clear(id, h.where(h.byId[id])); }
    const a = h.where(h.byId.wray), b = h.where(h.byId.edda), d = Math.hypot(a.x - b.x, a.y - b.y); assert.ok(d > .8 && d < 2.5, "side by side: " + d);
  }
  passed("whenever he is called and she is shown the light, they meet within a minute");
  for (const p of T.people) { const h = GAME(Q, T); assert.ok(typeof h.ask(p.id) === "string"); }
}
{ /* The card about the visitor only counts what was done. */
  const g = GAME(Q, T); g.look("sato"); g.look("dray"); g.look("dray"); g.read("sato"); g.ask("dray"); g.look("child"); g.G.t = 185; const c = g.card(), all = [c.name, c.fact, ...c.lines].join("\n");
  assert.match(all, /Looked at: 2 of 30/); assert.match(all, /Phones read: 1 {3}Asked: 1/); assert.match(all, /Seen by: 1 {3}Stayed: 3 min/); const empty = GAME(Q, T).card(); assert.match(empty.lines.join(), /Looked at: 0 of 30/); { const h = GAME(Q, T); for (const p of T.people) h.read(p.id); const n = T.people.filter((p) => p.open.length).length; assert.match(h.card().fact, new RegExp(`Read ${n} phones`)); } passed("the card about the visitor is a count of the visit");
}
const code = ["app.js", "game.js", "square.js", "texts.js", "faces.js", "view.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n"), html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
assert.equal(code.match(/navigator|geolocation|getUserMedia|localStorage|sessionStorage|cookie|fetch\(|XMLHttp|toLocale|new Date|userAgent|\bscreen\.(width|height|orient)/)?.[0], undefined, "the page asks nothing about the visitor");
assert.equal((code + html).replace(/docs\/ctos-profiler\.html/, "").match(/watch.?dogs|ctos|blume|dedsec|aiden|pearce|ubisoft|chicago|profiler_app|vulnerability detected|access unlocked|brandon docks|the wards/i)?.[0], undefined, "names of the game stay out"); passed("nothing is asked about the visitor, and the game's names stay out");
if (process.argv.includes("--rules")) process.exit(0);

/* ---- the page ---- */
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  await withChrome(async ({ send, run, open, problems }) => {
    await send("Page.addScriptToEvaluateOnNewDocument", { source: require("./nogl.js") });
    const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
    const key = async (name, modifiers = 0) => { const text = name === "Enter" ? "\r" : name.length === 1 ? name : undefined, p = { key: name, code: name, windowsVirtualKeyCode: VK[name] || name.toUpperCase().charCodeAt(0), modifiers }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(30); };
    const point = async (x, y, type) => send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
    const click = async (sel) => { const [x, y] = await run(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.checkVisibility()); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); for (const t of ["mouseMoved", "mousePressed", "mouseReleased"]) await point(x, y, t); await sleep(30); };
    /* The clock is moved by hand, so that a slow machine sees the same evening. */
    const load = async (width, reduce) => { await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await send("Emulation.setDeviceMetricsOverride", { width, height: 740, deviceScaleFactor: 1, mobile: false }); await open("/ctos-profiler/"); };
    const hold = () => run("window.requestAnimationFrame = () => 0; LAMPLIGHTER.S.frozen = LAMPLIGHTER.S.blind = true; 1"), go = (s, dt) => run(`LAMPLIGHTER.run(${s}, ${dt || 1 / 30}); 1`), S = (what) => run(`(() => { const F = LAMPLIGHTER, S = F.S, G = F.game.G; return ${what}; })()`), text = (id) => run(`document.getElementById("${id}").textContent`);

    /* A fresh visit: nothing is clicked. */
    await load(1440); assert.equal(await run("document.activeElement.id"), "stage"); await hold(); assert.ok(await S("S.sel && !document.getElementById('card').hidden"), "a card is there at once");
    await key("Tab"); assert.ok(await run("!!document.activeElement.closest('#stage') && document.activeElement.id !== 'stage' && document.activeElement.checkVisibility()"), "the first Tab stays in the tribute"); const act = await run("document.activeElement.dataset.act"), who = await S("S.sel"); await key("Enter");
    assert.ok(await S(act === "read" ? `G.read["${who}"] === 1` : "S.follow === true"), "the first Enter acts on that person"); assert.equal(await run("location.pathname"), "/ctos-profiler/");
    /* What a screen reader is told: full stops, one at a time. */
    assert.deepEqual(await run(`Object.keys(TEXTS.things).concat(TEXTS.people.map((p) => p.id)).filter((id) => { const F = LAMPLIGHTER; F.choose(id); const said = () => /[.!?][”)]?[.]|[^.!?”)]$/.test(document.getElementById("live").textContent); let bad = said(); if (TEXTS.things[id]) return bad; F.deed("read"); bad ||= said(); F.deed("ask"); return bad || said(); })`), []); passed("no line for a screen reader ends in two full stops");
    await load(1440); await hold(); const one = await S("S.sel"); await key("Enter"); assert.ok(await S(`S.follow || G.read["${one}"] === 1`), "Enter alone acts too"); passed("fresh visit: the first Tab and the first Enter act inside the tribute");

    /* The card: half a second, wrong signs at the end, then the clean text. */
    await run("LAMPLIGHTER.choose('moss'); 1"); const strip = () => run("[...document.querySelectorAll('#lines p')].map((p) => p.dataset.now)"); await go(.05, .01); assert.deepEqual(new Set(await strip()), new Set([""]), "boxes begin empty");
    await go(.25, .01); const half = await strip(); assert.ok(half[1].length > 5 && half[1].length < 30 && /[%*\/$xX_]{1,3}$/.test(half[1]), half[1]); await go(.3, .01); assert.deepEqual((await strip()).slice(0, 3), ["Moss, Winnie", "Lifts more than her doctor knows", "Age: 74"]); passed("the card is written in half a second, with wrong signs at the end of the line");

    /* Arrows choose, a jump lasts a second, Esc goes back. */
    const a = await S("S.sel"); await key("ArrowRight"); assert.notEqual(await S("S.sel"), a); await key("2"); assert.equal(await S("S.mode"), "jump"); await go(.9); assert.equal(await S("S.mode"), "jump"); await go(.2); assert.deepEqual(await S("[S.mode, S.cam, G.jumps]"), ["look", 2, 1]); await key("Escape"); await go(1.03); assert.equal(await S("S.mode"), "jump"); await go(.15); assert.deepEqual(await S("[S.mode, S.cam]"), ["look", 0]); passed("a jump takes 1.0 s, and the way back 1.07 s");
    /* Pointing at somebody is enough. */
    await key("1"); await go(1.2); const t = await S("(() => { F.tick(.001); const s = F.seen.find((s) => !s.thing && s.id !== S.sel && document.elementFromPoint(s.x, s.y + 50)?.id === 'view'); return s && [s.id, s.x, s.y + document.getElementById('stage').getBoundingClientRect().y]; })()"); assert.ok(t, "somebody stands free"); await point(t[1], t[2], "mouseMoved"); await sleep(60); assert.equal(await S("S.sel"), t[0]); passed("pointing at a walker brings the card");

    /* Nobody asks: the hints come one by one, 45 s apart, and the last one names a place. */
    assert.equal(await text("hinted"), ""); await go(46, .1); assert.match(await text("hinted"), /arrow keys|One is not/); await go(92, .1); assert.match(await text("hinted"), /camera 2/); passed("a hint comes by itself after each 45 s without news");
    for (const [width, reduce, mouse] of [[1440, false, false], [1440, false, true], [360, true, true]]) {
      const tag = `${width} px, ${mouse ? "pointer" : "keyboard"}${reduce ? ", reduced motion" : ""}`; if (reduce) { await load(width, reduce); await hold(); }      /* the second evening follows the first, after "Another evening" */
      const doIt = async (sel, k) => mouse ? click(sel) : key(k), pin = async (id) => { await doIt("#tomap", "m"); assert.ok(await run("!document.getElementById('map').hidden")); if (mouse) await click(`[data-thing=${id}]`); else { for (let i = 0; i < 30 && await run(`document.activeElement.dataset.thing !== "${id}"`); i++) await key("Tab"); await key("Enter"); } await go(1.2); assert.equal(await S("S.sel"), id); };
      if (mouse && !reduce) { const sound = () => run("document.getElementById('sound').getAttribute('aria-pressed')"); assert.equal(await sound(), "false"); await click("#sound"); assert.equal(await sound(), "true"); await click("#sound"); passed("sound is off until asked"); }
      await pin("phone"); assert.match(await text("lines"), /EAST SIDE SHUT/); await key("Enter"); assert.ok(!await S("G.trips.wray"));
      await S("(G.t = 40, F.choose('edda'), F.choose('wray'), 1)"); await S("(F.choose('edda'), 1)"); await doIt("#card [data-act=read]", "Enter"); assert.match(await text("lines"), /blue scarf/); assert.match(await text("goal"), /Bring them together/);
      await pin("cabinet"); await doIt("#card [data-act=act]", "Enter"); await go(1.1); assert.equal(await S("S.mode"), "net"); assert.ok(await run("document.activeElement.parentElement.id === 'nodes'"));
      const inside = await run("[...document.querySelectorAll('#nodes button')].every((b) => { const r = b.getBoundingClientRect(); return r.x >= -2 && r.right <= innerWidth + 2 && r.y > 45 && r.bottom < innerHeight; })"); assert.ok(inside, "every ring is on the screen");
      if (mouse) for (const i of answer) await click(`#nodes button:nth-child(${i + 1})`); else { await key("ArrowDown"); await key("ArrowUp"); for (let i = 0; i < 20 && !await S("S.won"); i++) { await key("?"); assert.match(await text("nethint"), /marked ring/); await key("Enter"); } }
      await go(1.2); assert.equal(await S("S.mode"), "film"); assert.ok(await S("G.open")); if (!reduce) { await go(6, .1); assert.ok(await S("S.film.t < 7")); } await go(3.2, .1); assert.match(await text("ribbon"), /LINDEN EAST/); await go(4.5, .1); assert.match(await text("east"), /OPEN/); await doIt("#unmap", "Escape"); assert.ok(await run("document.getElementById('map').hidden"));
      await pin("phone"); await doIt("#card [data-act=act]", "Enter"); assert.equal(await text("callee"), "Telephone"); await go(40, .1); assert.equal(await text("callee"), "Anselm");
      await pin("lamp"); await doIt("#card [data-act=act]", "Enter"); await go(45, .1); assert.ok(await S("G.met")); await go(12, .1); assert.equal(await S("S.mode"), "end"); assert.match(await text("endlines"), /Looked at: \d+ of 30/); assert.match(await run("document.getElementById('end').textContent"), /only of what you did on this page/);
      assert.ok(await run("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll"); await doIt("#again", "Tab"); if (!mouse) await key("Enter"); assert.deepEqual(await S("[S.mode, G.open, G.jumps]"), ["look", false, 0]); passed(`the whole evening, ${tag}`);
    }
    assert.deepEqual(problems, []); passed("no console errors and no outside requests");
  });
})().catch((e) => { console.error(e); process.exit(1); });
