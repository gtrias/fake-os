// Test of TERNLINE: node wing-commander/test.js   (needs Chrome; --rules for the part without it)
// Whole nights by the rules first, then one night in one headless Chrome, with the tribute's own clock moved by hand.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const P = require("./patrol.js"), S = require("./screen.js"), K = require("./cockpit.js"), F = require("./faces.js");
const passed = (what) => console.log("ok  ", what), DT = 1 / 30;

/* ---- the rules: a pilot that does what the sentence below the picture says ---- */
function night({ seed = 7, ans = {}, way = "short", cruise = 180, every = 8, until = "end", most = 700 } = {}) {
  const w = P.start(seed), G = w.G; let last = -9, waited = 0, heat = 0; w.launch();
  const flash = (gap, near = 9) => { if (G.t - last > gap && w.off(w.goal().p) < near) { w.flash(); last = G.t; } };
  for (let t = 0; G.phase !== until && t < most; t += DT) {
    G.auto = true; const s = G.sis, go = (v) => { G.me.command = v; }; heat = Math.max(heat, s.heat); assert.ok(w.hint().length > 5);
    if (G.phase === "choose") w.choose(way);
    if (G.ask) { waited += DT; const a = ans[G.ask.id] ?? 0; if (a >= 0 && waited > 2) { w.answer(a); waited = 0; } } else waited = 0;
    if (G.phase === "wick") { const near = w.goal().d < 1600; go(near ? 60 : 320); if (near) flash(1, .1); } else if (G.phase === "tallow") go(300);
    else if (w.goalName() === "SISKIN") { go(w.goal().d > 400 ? 160 : 0); flash(1.5, .5); } else if (G.phase === "home") { go(s.stopped ? 0 : cruise); flash(every); } else if (G.phase === "deck") { go(G.first && !s.landed ? 0 : 100); flash(G.first ? 1.5 : 6); }
    w.step(DT); w.take();
  }
  return { w, G, heat, words: w.report().map((r) => r[0]).join(" ") };
}
{
  const one = night(); assert.equal(one.G.end, "deck"); assert.ok(one.G.sis.landed && one.G.done.wick && one.G.told && one.G.knocks > 0); assert.match(one.words, /Siskin is home.*heard it from you/); passed("a night from the tube to the deck, through the ice");
  const two = night({ way: "long", ans: { deck: 1, engines: 1 } }); assert.equal(two.G.end, "deck"); assert.ok(two.G.done.ember && !two.G.told); assert.ok(two.G.sis.air < one.G.sis.air); assert.match(two.words, /EMBER.*wire on her desk/); passed("the long way costs air, and has other words at the end");
  const mute = night({ ans: Object.fromEntries(Object.keys(P.TALK).map((k) => [k, -1])) }); assert.equal(mute.G.end, "deck"); assert.ok(mute.G.sis.trust < 0 && one.G.sis.trust > 0); assert.match(mute.words, /You could say more/); passed("silence is an answer too, and Siskin remembers it");
  const fast = night({ cruise: 240, way: "long" }); assert.ok(fast.heat > 99, "his engine stops"); assert.ok(fast.G.end); passed("led too fast, his engine gets hot and stops");
  const dark = night({ until: "home" }); for (let t = 0; t < 40; t += DT) { dark.G.ask = null; dark.w.step(DT); } assert.equal(dark.G.sis.sees, false); assert.equal(dark.w.goalName(), "SISKIN"); assert.match(dark.w.hint(), /lost your light/); dark.G.auto = true; dark.G.me.command = 60; for (let t = 0; t < 12; t += DT) { dark.G.ask = null; dark.w.step(DT); } dark.w.flash(); assert.equal(dark.G.sis.sees, true); passed("without your lamp he stops; one flash and he comes again");
  dark.G.sis.air = 1; for (let t = 0; t < 3; t += DT) dark.w.step(DT); assert.equal(dark.G.end, "out"); assert.match(dark.words, /./); assert.match(dark.w.report()[0][0], /got him in time/); passed("no way to lose him: the tug is in time");
}
{ /* What an answer changes. */
  const far = night({ until: "blind" }).G, near = night({ until: "blind", ans: { round: 1 } }).G, d = (g) => P.dist(g.sis.p, g.me.p); assert.ok(d(far) > d(near) * 2.5, `${d(far)} ${d(near)}`);
  const w = P.start(3), G = w.G; w.launch(); while (G.phase !== "wick") w.step(DT); G.ask = { id: "piano", rows: P.TALK.piano.ask, left: 9, all: 9 }; w.answer(1); assert.ok(G.lamp && !G.look); G.ask = { id: "log", rows: P.TALK.log.ask, left: 9, all: 9 }; w.answer(1); assert.equal(G.log2, 1); passed("an answer moves Siskin, lights Oake's lamp, or brings Control back at a worse moment");
}
{ /* Damage on the panel. */
  const { w, G } = night({ until: "blind" }); assert.ok(G.out.radar && G.hitLine.endsWith("OUT") && G.mend); const n = Object.keys(G.out).length; for (let t = 0; t < 15; t += DT) w.step(DT); assert.ok(Object.keys(G.out).length < n || G.knocks > 1); G.out = { radar: true, lamp: true }; G.mend = "radar"; assert.equal(w.mendNext(), "lamp"); assert.equal(w.most(), 3); G.out = { engine: true }; G.me.command = 400; for (let t = 0; t < 5; t += DT) w.step(DT); assert.ok(G.me.speed < 165); passed("a broken part slows the ship, mends in time, and the pilot chooses which one first");
}
{ /* The door. */
  const { w, G } = night({ until: "deck", ans: { deck: 1 } }); G.auto = true; for (let t = 0; t < 60 && !G.rounds; t += DT) { G.me.command = 240; w.step(DT); } assert.equal(G.rounds, 1); assert.ok(!G.end); passed("too fast at the door: round again, no harm done");
  const x = night({ until: "tallow" }); assert.equal(x.w.tug(), false); assert.equal(x.G.phase, "tallow"); assert.equal(x.w.tug(), true); assert.equal(x.G.end, "tug"); passed("the tug asks twice before it ends the patrol");
}
/* Every line fits its place, every letter exists, every face draws. */
for (const [id, t] of Object.entries(P.TALK)) for (const l of [...t.say, ...(t.none ?? []), ...(t.then ?? []).flat()]) assert.ok(S.wrap("CONTROL: " + l, 280).length <= 2 && !/[^A-Za-z0-9 .,:;?!'"{}-]/.test(l), id);
for (const t of Object.values(P.TALK)) if (t.ask) assert.ok(t.ask.reduce((n, r) => n + S.wrap(r, K.WIDE - 8).length, 0) * 7 + (t.ask.length - 1) * 3 <= 36);
const faces = F.names.map((n) => { F.draw(n, {})(0, 0); return S.buf.slice(0, 66 * 320).join(); }); assert.equal(new Set(faces).size, 3); passed("all talk fits the glass and the display; three different faces");

const files = ["index.html", "style.css", "app.js", "patrol.js", "outside.js", "faces.js", "cockpit.js", "screen.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("docs/wing-commander.html", "");
assert.equal(files.match(/wing commander|kilrathi|confed|\borigin\b|tiger'?s claw|\b(hornet|scimitar|rapier|raptor|dralthi|salthi|jalthi|krant)\b|\b(maniac|paladin|iceman|bossman|spirit|falcon|halcyon)\b|dart df|javelin|vid-?com|\beject\b|blaster|weapon|killer bees|vega|gemini/i)?.[0], undefined); passed("no name or label of the game is in the page");
assert.equal(files.match(/fetch\(|XMLHttp|WebSocket|localStorage|sessionStorage|indexedDB|cookie|geolocation|getUserMedia|https?:\/\//)?.[0], undefined); passed("no request, no storage");
if (process.argv.includes("--rules")) process.exit(0);

/* ---- the page ---- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs");
  setTimeout(() => { console.error("FAIL Chrome did not answer within 50 s"); process.kill(process.pid, "SIGTERM"); }, 50000).unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
    const down = (k) => send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0), text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }), up = (k) => send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) });
    const key = async (...l) => { for (const k of l) { await down(k); await up(k); } };
    const focus = () => run(`(() => { const a = document.activeElement; return a === document.body ? "BODY" : !document.getElementById("stage").contains(a) ? "outside" : a.closest("[hidden]") ? "hidden" : a.id || a.dataset.do; })()`);
    const G = (e) => run(`(() => { const T = TERNLINE, W = T.W, G = T.G; return ${e}; })()`), now = () => run(`document.getElementById("now").textContent`);
    const until = async (e, most) => assert.ok(await run(`TERNLINE.until((G) => ${e}, ${most ?? 120})`), "never came: " + e);
    const press = async (x, y, id = "view", w = 320, h = 200) => { const [a, b] = await run(`(() => { const e = document.getElementById("${id}"); e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return [r.x + ${x} / ${w} * r.width, r.y + ${y} / ${h} * r.height]; })()`); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: a, y: b, button: "left", clickCount: 1 }); };
    const load = async (width, height) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 }); await open("/wing-commander/"); };

    /* A fresh visit: nothing is clicked. */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await load(1440, 900); assert.equal(await focus(), "view"); assert.equal(await run(`document.getElementById("sound").getAttribute("aria-pressed")`), "false");
    await key("Tab"); assert.equal(await focus(), "launch"); await key("Enter"); assert.notEqual(await G("G.phase"), "tube"); assert.equal(await run("location.pathname"), "/wing-commander/"); passed("fresh visit: the first Tab and Enter leave the tube, not the page");
    const t0 = Date.now(); while (await G("G.phase") !== "wick") assert.ok(Date.now() - t0 < 15000, "the flight does not start"); await run("TERNLINE.freeze()"); assert.equal(await focus(), "view"); passed("the clock of the page flies the ship");

    /* Hands. */
    await down("ArrowLeft"); const a0 = await G("G.me.yaw"); await run("TERNLINE.skip(1)"); await up("ArrowLeft"); assert.ok(await G("G.me.yaw") < a0 - .3); await key("w", "w"); assert.equal(await G("G.me.command"), 240); await key("s"); assert.equal(await G("G.me.command"), 220);
    await key("a"); assert.equal(await G("G.auto"), true); await run("TERNLINE.skip(3)"); assert.ok(await G("W.off(W.goal().p)") < .03); await press(204, 108); assert.equal(await G("G.me.command"), 240); await press(110, 108); assert.equal(await G("G.me.command"), 220); passed("steering, speed and the helm that turns by itself, by keys and on the panel");

    /* A voice at the wrong moment: the face covers the course, then the answers. */
    await until("G.ask && G.ask.id === 'kettle'"); assert.match(await now(), /SISKIN waits/); assert.equal(await run(`document.querySelectorAll("#answers button").length`), 2);
    await run(`document.querySelector("#answers button").focus()`); await key("Enter"); assert.equal(await G("G.answers.kettle"), 0); assert.equal(await focus(), "view"); await until("G.talk"); assert.equal(await G("G.talk.for >= 2 && G.talk.for <= 3.5"), true); await until("!G.talk"); assert.equal(await G("G.snow"), .5); passed("a call takes the display, an answer gives it back; two seconds of face, half a second of snow");
    await until("!G.snow && !G.lines.length"); await key("c"); assert.equal(await G("G.ask.id"), "link"); await press(256, 156); assert.equal(await G("G.ask.id"), "orders"); await key("5"); assert.equal(await G("G.ask"), null); await key("m"); assert.equal(await G("T.screen"), "chart"); await run("TERNLINE.skip(1)"); const t1 = await G("G.t"); await run("TERNLINE.skip(1)"); assert.equal(await G("G.t"), t1); await key("Escape"); assert.equal(await G("T.screen"), "cockpit"); passed("the link and the chart open and close, and time waits for the chart");

    /* WICK, then the ice. */
    await run(`(() => { const G = TERNLINE.G; G.me.p = [-8100, 230, 790]; G.me.speed = G.me.command = 40; TERNLINE.skip(1.5); })()`); assert.match(await now(), /0 of 3/); for (let i = 0; i < 3; i++) { await key("f"); await run("TERNLINE.skip(1.2)"); } assert.equal(await G("G.phase"), "tallow"); passed("three flashes light WICK");
    await run(`(() => { const G = TERNLINE.G; G.me.p = [-8300, 60, -5200]; G.sis.p = [-8280, 40, -5500]; G.me.yaw = 3.05; G.me.speed = G.me.command = 260; G.at = G.t - 20; G.auto = true; })()`);
    for (let i = 0; i < 6 && await G("G.phase") !== "blind"; i++) { await until("G.ask || G.phase === 'blind'"); if (await G("!!G.ask")) await key("2"); } assert.equal(await G("G.phase"), "blind"); assert.match(await now(), /cannot see/); assert.equal(await G("G.auto"), false); await key("a", "s", "s"); for (let i = 0; i < 9 && await G("G.phase") !== "seen"; i++) { await run("TERNLINE.skip(2)"); await key("f"); } assert.equal(await G("G.phase"), "seen"); await until("G.ask"); await key("2"); await until("!G.talk && !G.lines.length && !G.snow"); assert.equal(await G("T.screen"), "chart"); await run("TERNLINE.skip(.4)");
    await run(`document.querySelector('[data-do="way0"]').focus()`); await key("Enter"); assert.equal(await G("G.phase"), "home"); assert.equal(await focus(), "view"); passed("the accident, the lamp that finds him, and the way home chosen on the chart");

    /* Home, by the same keys. */
    await run(`(() => { const G = TERNLINE.G; const p = [-2700, 30, -2550]; G.me.p = [...p]; G.sis.p = [p[0] + 150, 20, p[2] + 130]; G.me.yaw = .81; G.auto = true; G.rocks = []; G.me.speed = G.me.command = 120; })()`);
    for (let i = 0; i < 60 && await G("G.phase") !== "end"; i++) { if (await G("G.ask && G.ask.id === 'deck'")) await key("2"); else if (await G("!!G.ask")) await key("1"); if (i % 2) await key("f"); await run("TERNLINE.skip(2)"); }
    assert.equal(await G("G.end"), "deck"); await run("TERNLINE.skip(9)"); assert.equal(await G("T.screen"), "page"); assert.match(await run("TERNLINE.W.report().map((r) => r[0]).join(' ')"), /Siskin is home/); assert.equal(await focus(), "view"); await key("Tab"); assert.equal(await focus(), "again"); await key("Enter"); assert.equal(await G("G.phase"), "tube"); assert.equal(await focus(), "view"); passed("both land, the log is written, and one can fly again");

    /* The panel is where the frame has it. */
    const at = await run(`(() => { TERNLINE.skip(6); const c = document.getElementById("view").getContext("2d"), p = (x, y) => [...c.getImageData(x, y, 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join(""); const r = document.getElementById("view").getBoundingClientRect(); return { left: p(7, 160), right: p(311, 160), column: p(160, 86), box: p(115, 112), door: p(160, 9), ratio: r.width / r.height }; })()`);
    assert.deepEqual([at.left, at.right, at.column, at.box, at.door], ["8989ae", "8989ae", "ffffff", "b8bad5", "3f0000"]); assert.ok(Math.abs(at.ratio - 4 / 3) < .01); passed("the panel stands at the measured points, in 4:3");

    /* Less motion and a narrow window. */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await load(360, 740); await run("TERNLINE.skip(8)"); const n0 = await G("T.frames"); await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))"); assert.ok(await G("T.frames") - n0 <= 1, "a still page draws nothing"); await run("TERNLINE.freeze()"); await key("Enter"); assert.equal(await G("G.phase"), "wick"); await until("G.ask");
    assert.ok(await run("document.documentElement.scrollWidth <= innerWidth")); assert.ok(await run(`[...document.querySelectorAll("#desk button")].filter((b) => b.checkVisibility()).every((b) => b.getBoundingClientRect().height >= 40)`)); await press(20, 25, "right", 77, 68); assert.equal(await G("G.answers.kettle"), 0); passed("360 px wide: no sideways scroll, a larger display to touch, and stillness when nothing moves");
    await run(`document.getElementById("sound").click()`); assert.equal(await run(`document.getElementById("sound").getAttribute("aria-pressed")`), "true"); await key("f"); assert.deepEqual(problems, []); passed("sound only when asked for; no error in the console");
  });
  process.exit(0);
})().catch((e) => { console.error("FAIL", e.message, "\n" + (e.stack ?? "").split("\n").filter((l) => l.includes("test.js")).slice(0, 2).join("\n")); process.exit(1); });
