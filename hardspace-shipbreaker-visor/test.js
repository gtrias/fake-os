"use strict";
/* Test for hardspace-shipbreaker-visor (SLACKWATER). First the rules without a page: the right order, every wrong one, the help from any state.
   Then one headless Chrome: a fresh visit by keyboard, the ship by mouse, the whole work by touch at 360 px, the focus, the console.
   The page's own clock is moved by hand. Run: node hardspace-shipbreaker-visor/test.js     (the rules only: --rules) */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), S = require("./ship.js"), Y = require("./yard.js"), L = require("./lettering.js");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), passed = (what) => console.log("ok   " + what), pass = (g, s) => { for (let t = 0; t < s; t += .1) S.tick(g, .1); };
const cut = (g, id) => { S.act(g, id); assert.equal(g.cutting, id); for (let i = 0; i < 80 && g.cutting; i++) S.tick(g, .1); assert.ok(S.gone(g, id), id); };

/* ---- the right order ---- */
{
  const g = S.fresh(); S.look(g, null); assert.deepEqual(S.live(g, "tail"), ["power", "fuel", "cool", "core"]);
  assert.match(S.act(g, "cool"), /pinned while the core is hot/); assert.equal(g.open.cool, undefined);
  S.act(g, "core"); S.act(g, "fuel"); S.act(g, "air"); pass(g, 3); const left = g.level.fuel; S.act(g, "power"); pass(g, 3);
  assert.equal(g.level.fuel, left, "without power the pump stands still"); assert.match(S.offer(g, "fuel").label, /pump has stopped/); S.act(g, "power"); pass(g, 7);
  assert.equal(g.level.core, 0); assert.equal(g.level.fuel, 0); assert.equal(g.level.air, 0); S.act(g, "cool"); pass(g, 6); S.act(g, "power"); assert.equal(S.risk(g), 0); assert.equal(S.offer(g, "power").can, false);
  for (const j of S.JOINTS) { cut(g, j); pass(g, 6); } assert.equal(g.skin, S.SKIN); assert.equal(g.live, 0); assert.equal(S.finish(g), false, "the box is not home yet");
  S.act(g, "box"); assert.match(S.give(g, 0), /asleep/); assert.equal(g.owner, null); assert.match(S.give(g, 2), /Nineteen years/); assert.equal(S.finish(g), true); assert.ok(Math.abs(S.progress(g) - 1) < 1e-9);
} passed("lines emptied in the right order: five cold cuts, nothing lost, and the board goes to its owner");

/* ---- wrong orders cost skin, and can still be finished ---- */
for (const order of [S.JOINTS, [...S.JOINTS].reverse(), ["lantern", "tail", "plate", "port", "starboard"]]) {
  const g = S.fresh(); for (const j of order) { assert.ok(S.offer(g, j).danger || !S.live(g, j).length); cut(g, j); pass(g, 6); } assert.ok(g.live >= 2 && g.skin >= 2 && g.skin < S.SKIN, `${g.skin}`); assert.equal(S.risk(g), 0); S.act(g, "box"); S.give(g, 2); assert.ok(S.finish(g));
}
{ const g = S.fresh(); g.wide = true; let hot = false; for (const j of ["port", "plate"]) { S.act(g, j); for (let i = 0; i < 200 && !S.gone(g, j); i++) { S.tick(g, .1); if (g.hot) hot = true; if (!g.cutting) S.act(g, j); } } assert.ok(hot, "the wide flame overheats"); }
passed("a live cut costs skin and what was in the pipe, never the work; the wide flame gets too hot");

/* ---- the help leads to the end from every beginning ---- */
for (let first = 0; first < 2 ** 5; first++) {
  const g = S.fresh(); g.sounded = true; S.VALVES.forEach((v, i) => { if (first >> i & 1) S.act(g, v); }); let n = 0;
  for (; n < 200 && !S.finish(g); n++) { const h = S.hint(g); if (h.id && S.there(g, h.id) && S.offer(g, h.id).can && !g.cutting) S.act(g, h.id); else if (g.box === "taken" && !g.owner) S.give(g, 2); pass(g, 1); }
  assert.ok(g.over, `${first}: ${S.hint(g).say}`); assert.equal(g.live, 0);
} passed("what the help says leads to a cold ship and the end, whatever was touched first");
for (const [id, p] of Object.entries(S.PARTS)) { assert.ok(Y.AIM[id], id); assert.ok(L.wrap(p.text, 39).length <= 6, id + " fits on its card"); assert.ok(p.name.length <= 23, p.name); for (const ch of p.name + p.text + p.family) assert.ok(ch === " " || L.strokes[ch], `letter ${ch}`); }

/* ---- what must stay out ---- */
const all = [read("index.html").replace(/href="[^"]*"/g, ""), ...["lettering.js", "ship.js", "yard.js", "view.js", "visor.js", "app.js", "style.css"].map(read)].join("\n");
assert.equal(/hardspace|shipbreaker|blackbird|focus ent|\blynx\b|everwork|morrigan|mackerel|javelin|\batlas\b|gecko|medusa|longiaru|\bweaver\b|\blou\b|kaito|deedee|rhodes|nanocarbon|unpressurized|thrusters|\bhlth\b|demo charge|cut lvl/i.exec(all)?.[0], undefined, "a name of the game");
assert.equal(/https?:\/\/|fetch\(|XMLHttp|@import|refs\/|compare\//.exec(all)?.[0], undefined, "an address"); for (const p of S.CREW) assert.ok(p.now >= 18); assert.match(all, /let audio = null, on = false/); passed("no names of the game and no addresses; the people are adults; sound is off");
if (process.argv.includes("--rules")) process.exit(0);

(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"), URL = "/hardspace-shipbreaker-visor/", limit = setTimeout(() => { console.error("FAIL Chrome does not answer: the page part of the test took more than 50 s"); process.exit(1); }, 50e3);
  await withChrome(async ({ send, run, open, problems }) => {
    const VK = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, F1: 112, F2: 113, Escape: 27 }, key = async (k, modifiers = 0) => { const p = { key: k, code: k, modifiers, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
    const see = () => run(`(() => { const a = document.activeElement, V = SLACKWATER, t = (i) => document.getElementById(i).textContent; return { on: a.id || a.textContent.trim().slice(0, 40), bar: !!a.closest(".site-bar"), body: a === document.body, shown: a.checkVisibility(), tab: V.tab, aim: V.aim, panel: V.panel, level: V.g.level, cut: V.g.cut, skin: V.g.skin, cutting: V.g.cutting, owner: V.g.owner, over: V.g.over, goal: t("goal"), note: t("note"), act: t("do"), say: t("find-say"), lid: t("find-lid"), yaw: V.to.yaw, wide: document.documentElement.scrollWidth - innerWidth }; })()`);
    const step = (s) => run(`SLACKWATER.step(${s}, .2)`), size = (width, height, mobile) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }), kept = (v) => assert.ok(!v.bar && !v.body && v.shown, `the focus is on something that can be used: ${v.on}`), hold = () => run("SLACKWATER.hold(); SLACKWATER.sharp(.3)");
    await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await size(1000, 640, false);

    /* a fresh visit by keyboard: no click before */
    await open(URL); await key("Tab"); let v = await see(); kept(v); assert.equal(v.on, "prev", "the first Tab goes on inside the tribute"); await open(URL); v = await see(); assert.equal(v.on, "do"); await key("Enter"); v = await see(); assert.equal(v.tab, "lines", "the first Enter raises the sounder"); kept(v); passed("document.activeElement: the first Tab and the first Enter of a fresh visit act inside the tribute");
    await hold(); const took = await run(`Math.min(...[1, 2, 3].map(() => { const t = performance.now(); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })); SLACKWATER.step(.1); return performance.now() - t; }))`); assert.ok(took < 500, `a key is answered in ${took} ms`); assert.ok((await see()).aim, "an arrow goes to a part");
    assert.equal(await run(`(() => { const V = SLACKWATER; return V.fine; })()`), .3);

    /* keys: see, understand, cut one joint live and one cold */
    for (const [k, tab] of [["1", "frame"], ["3", "loose"], ["2", "lines"]]) { await key(k); assert.equal((await see()).tab, tab); } await run(`document.getElementById("see-lines").focus()`); await key("ArrowRight"); v = await see(); assert.equal(v.tab, "loose"); assert.equal(v.on, "see-loose"); await key("x"); v = await see(); assert.equal(v.tab, null); assert.equal(v.on, "do", "the tab goes away with the sounder, and the focus goes to the action");
    await run("SLACKWATER.run((g) => { g.known = {}; }); SLACKWATER.target('port')"); v = await see(); assert.match(v.note, /not looked inside/); assert.equal(v.act, "Cut without looking"); await key("x"); v = await see(); assert.match(v.note, /Still inside: fuel/); assert.equal(v.act, "Lower the sounder"); await key("Enter"); v = await see(); assert.equal(v.act, "Cut it live"); await key("Enter"); await step(3.4); v = await see(); assert.equal(v.cut.port, 1); assert.equal(v.skin, 10); assert.match(v.note, /burnt in one breath/); kept(v);
    await run("SLACKWATER.target('air')"); await key("Enter"); await step(7); v = await see(); assert.equal(v.level.air, 0); await run("SLACKWATER.target('plate')"); assert.equal((await see()).act, "Cut without looking"); await key("x"); assert.match((await see()).note, /Safe to cut/); await key("x"); assert.equal((await see()).act, "Cut"); await key("Enter"); await step(1); assert.equal((await see()).cutting, "plate"); await step(2.6); v = await see(); assert.equal(v.cut.plate, 1); assert.equal(v.skin, 10, "a cold cut costs nothing"); passed("by keyboard: the sounder tells what is inside; a live cut costs three segments of skin, a cold one none");

    /* mouse: a part, its action, turning around the ship */
    const mouse = (type, [x, y], buttons = 1) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 }), click = async (p) => { await mouse("mousePressed", p); await mouse("mouseReleased", p, 0); }, at = (id) => run(`(() => { const s = SLACKWATER.spots().find(([i]) => i === "${id}"), r = document.getElementById("picture").getBoundingClientRect(); return s && [r.x + s[1], r.y + s[2]]; })()`);
    await key("b"); await step(4); assert.equal((await see()).aim, null); await click(await at("core")); v = await see(); assert.equal(v.aim, "core", "a press on a dot goes there"); kept(v); await step(3); const yaw = v.yaw; await mouse("mousePressed", [300, 300]); await mouse("mouseMoved", [360, 310]); await mouse("mouseMoved", [420, 320]); await mouse("mouseReleased", [420, 320], 0); v = await see(); assert.ok(Math.abs(v.yaw - yaw) > 15, "dragging turns around the ship"); assert.equal(v.aim, "core"); await step(2); await run("new Promise((r) => setTimeout(r, 360))"); await click(await at("core")); assert.match((await see()).note, /rods go down/, "a second press acts"); await click(await run(`(() => { const r = document.getElementById("picture").getBoundingClientRect(); return [r.x + r.width * 480 / 1920, r.y + r.height * 980 / 1080]; })()`)); assert.equal((await see()).tab, "lines", "the name on the glass works too"); await key("x"); passed("by mouse: press a part, press it again, drag around it");
    for (const id of ["next", "prev", "sounder", "hint", "back", "lamp", "flame"]) { await run(`document.getElementById("${id}").focus()`); await key("Enter"); kept(await see()); } if ((await see()).tab) await key("x"); assert.deepEqual(problems, []);

    /* the whole work by touch, on a telephone, without movement */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await size(360, 740, true); await open(URL); await hold();
    const tap = async (q) => { const [x, y] = await run(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(q)})].find((x) => x.checkVisibility()); if (!e) throw new Error("not there: " + ${JSON.stringify(q)}); e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), p = [r.x + r.width / 2, r.y + r.height / 2]; if (!e.contains(document.elementFromPoint(...p))) throw new Error("covered: " + e.id); if (r.width < 43.5 || r.height < 43.5) throw new Error("small: " + e.id + " " + r.width + " " + r.height); return p; })()`); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); const v = await see(); assert.ok(v.wide <= 0, "nothing sideways"); return v; };
    v = await tap("#do"); assert.equal(v.tab, "lines"); for (const t of ["frame", "loose", "lines"]) assert.equal((await tap("#see-" + t)).tab, t);
    for (const [id, s] of [["core", 10], ["fuel", 7], ["cool", 6], ["air", 7], ["power", 1]]) { v = await tap("#hint"); assert.ok(v.aim, v.note); if (v.aim !== id) assert.ok(["air", "cool"].includes(v.aim)); const now = v.aim; v = await tap("#do"); await step(s); assert.equal((await see()).level[now], 0, now); } assert.equal((await see()).goal, "She is cold: five joints to cut");
    for (let i = 0; i < 24; i++) { v = await see(); if (v.over) break; if (v.panel === "board") { v = await tap("#who button"); assert.match(v.say, /asleep/); kept(v); v = await tap("#who button:nth-child(3)"); assert.match(v.say, /Nineteen years/); assert.equal(v.on, "find-close", "the answers go away and the focus goes to the next action"); v = await tap("#find-close"); kept(v); continue; } v = await tap("#hint"); if (!v.aim) { await step(6); continue; } if (v.act === "Lower the sounder") v = await tap("#do"); v = await tap("#do"); if (!v.panel) await step(4); }
    assert.ok(v.over, v.goal); assert.equal(v.panel, "end"); assert.equal(v.skin, 13); assert.match(v.lid, /knight to f6/); kept(v); v = await tap("#find-again"); assert.equal(v.over, false); assert.equal(v.on, "do"); passed("the whole work by touch at 360 px with reduced motion: five cold cuts, and Sella has answered");
    const slow = await run("(() => { const V = SLACKWATER; return V.speed; })()"); assert.equal(slow, 0, "no flight with reduced motion"); assert.deepEqual(problems, []); passed("no errors in the console and no request to another host");
  });
  clearTimeout(limit); process.exit(0); // a process that Chrome left behind may still hold its output open
})().catch((e) => { console.error("FAIL", e.message ?? e); process.exit(1); });
