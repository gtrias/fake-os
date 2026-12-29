// Test of TAILORBIRD: node no-time-to-die-lab/test.js   (needs Chrome; --rules for the part without it)
// All four patients by the rules first, then one visit in one headless Chrome, with the tribute's own clock moved by hand.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const B = require("./core.js");
const passed = (what) => console.log("ok  ", what), DT = .04;
const until = (W, f, most = 30) => { for (let t = 0; t < most; t += DT) { if (f(W.G)) return true; W.pass(DT); } return false; };

/* ---- the rules: a visitor who does what the sentence says ---- */
const to = {
  look(W) { W.turnFocus(W.patient().focus + 3); assert.ok(until(W, (g) => g.step === "look")); },
  wash(W) { to.look(W); W.show(W.blocks().indexOf(W.patient().odd)); assert.ok(W.choose()); },
  lamp(W) { to.wash(W); assert.ok(W.wash()); assert.ok(until(W, (g) => g.step === "lamp")); assert.equal(W.G.dust, 0); },
  pick(W) { to.lamp(W); W.setLamp(W.patient().swarm); assert.ok(until(W, (g) => g.step === "pick")); },
  found(W) { to.pick(W); W.moveCross(W.patient().spot.x + .05, W.patient().spot.y - .05); assert.ok(W.pick()); },
  tried(W, aim) { if (W.G.step === "aim") assert.ok(W.setAim(aim)); W.setValve(W.goal()); assert.ok(until(W, (g) => g.step === "try")); assert.ok(W.try()); assert.ok(until(W, (g) => !g.sim)); },
  written(W) { assert.equal(W.G.step, "write"); assert.ok(W.write()); assert.ok(until(W, (g) => g.step === "mended")); },
};
{ /* A whole visit, each patient with its own cause. */
  const W = B.start(0), G = W.G, seen = [];
  for (const p of B.PATIENTS) {
    assert.equal(W.patient(), p); assert.equal(W.blocks().length, 5); assert.ok(W.blocks().includes(p.odd)); to.found(W);
    if (p.cause === "hungry") { W.setAim("one"); assert.equal(W.setValve(p.own + .1), false); assert.equal(G.step, "dry"); assert.ok(W.lookRoute()); assert.equal(W.screen(), "valves"); for (let i = 0; i < 40 && G.step === "route"; i++) W.turnValve(W.way().includes("B") ? 1 : 0); assert.ok(W.fed()); assert.equal(G.step, "valve"); }
    to.tried(W, p.cause === "right" ? "swarm" : "one");
    if (p.cause === "piece") { assert.equal(W.screen(), "thread"); assert.equal(W.place("link"), false); for (const s of B.GAPS) assert.ok(W.place(s)); }
    to.written(W); assert.equal(W.beatOne(), W.beatAll(), `${p.id}: one beat`); seen.push(p.cause); assert.ok(W.home());
    if (p !== B.PATIENTS.at(-1)) { assert.equal(G.step, "bank"); assert.ok(W.next()); }
  }
  assert.equal(G.step, "end"); assert.equal(new Set(seen).size, 4); assert.match(W.sentence(), /all four can go home/); assert.ok(W.next()); assert.deepEqual([G.step, G.p, G.done.length], ["focus", 0, 0]);
  passed("four patients, four causes, each one mended, and the visit starts again");
}
{ /* Mistakes are told and cost nothing. */
  const W = B.start(0), G = W.G; assert.equal(W.choose(), false); to.look(W); assert.equal(W.wash(), false); const w = W.here(); assert.equal(W.choose(), false); assert.ok(G.seen.includes(w)); assert.match(G.said, /No, in N \d+ they all move.*4 blocks left/); assert.notEqual(W.here(), w);
  const V = B.start(0); to.pick(V); assert.equal(V.pick(), false); assert.match(V.G.said, /stands still/); assert.equal(V.G.step, "pick");
  const U = B.start(0); to.found(U); assert.equal(U.write(), false); U.setValve(U.goal() - .2); assert.ok(U.try()); assert.ok(until(U, (g) => !g.sim)); assert.match(U.G.said, /The trial slips/); assert.equal(U.G.step, "valve"); to.tried(U); assert.equal(U.G.step, "write"); passed("a wrong block, a wrong place and a dial that is off are told, and the work goes on");
  const E = B.start(3); to.found(E); assert.match(E.trace().join(" "), /HEART/); to.tried(E, "one"); assert.equal(E.G.step, "aim"); assert.match(E.G.said, /follows a heart/); to.tried(E, "swarm"); assert.equal(E.G.step, "write");
  const S = B.start(0); to.found(S); S.setAim("swarm"); to.tried(S); assert.equal(S.G.step, "aim"); assert.match(S.G.said, /312 would leave/); passed("the trial shows who has to change: in the egg it is not the one");
}
{ const p = B.PATIENTS[0]; const W = B.start(0); to.lamp(W); W.setLamp(p.swarm); assert.equal(W.slide(), 0); assert.notEqual(W.slide(p.own), 0); W.setLamp(9); assert.equal(W.G.lamp, 5); W.setLamp(0); assert.equal(W.G.lamp, 1); W.moveCross(9, 0); assert.ok(Math.hypot(W.G.cross.x, W.G.cross.y) < .9); assert.equal(B.LINE, .24); assert.equal(B.TURN, 1.1); passed("the lamp stops the swarm and not the one; limits hold; a log line takes 0.24 s"); }
/* Nothing of the film is on the page. */
const files = ["index.html", "style.css", "core.js", "scope.js", "screens.js", "app.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("docs/no-time-to-die-lab.html", "").toUpperCase();
for (const w of ["BOND", "007", "NO TIME TO", "MI6", "SPECTRE", "SAFIN", "OBRUCHEV", "NOMI", "HERACLES", "POISON", "EON ", "MGM", "TERRITORY", "NANOBOT", "NAN_SCOP", "CAM_FEED", "BAT_12", "DEBUG", "DIAGNOSTIC EXE", "PROGRAM EXE", "HAPT.", "PROTEIN", "GENOME", "AMINE", "KXCDN", "WEAPON", "FAKE-OS"]) assert.ok(!files.includes(w), `"${w}" is on the page`);
assert.match(files, /<TITLE>[^<]*· FICTION-OS<\/TITLE>/); passed("no name or text of the film");
if (process.argv.includes("--rules")) process.exit(0);

/* ---- the page ---- */
const guard = setTimeout(() => { console.error("FAIL Chrome did not answer in 55 s"); process.exit(1); }, 55000); guard.unref();
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  await withChrome(async ({ send, run, open, problems }) => {
    const T = (e) => run(`(() => { const T = TAILORBIRD, W = T.W, G = T.G; return ${e}; })()`), step = () => T("G.step"), focus = () => run(`(document.activeElement.dataset.act ?? document.activeElement.id) || document.activeElement.tagName`), text = (id) => run(`document.getElementById("${id}").textContent`);
    const CODE = { Tab: 9, Enter: 13, Escape: 27 }, key = async (...ks) => { for (const k of ks) { const p = { key: k, windowsVirtualKeyCode: CODE[k] ?? 0, ...(k === "Enter" ? { text: "\r" } : k.length === 1 ? { text: k } : {}) }; await send("Input.dispatchKeyEvent", { type: p.text ? "keyDown" : "rawKeyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, windowsVirtualKeyCode: p.windowsVirtualKeyCode }); } };
    const mouse = (type, x, y, more) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: 1, clickCount: 1, ...more }), middle = (id) => run(`(() => { const r = document.getElementById("${id}").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; })()`), press = async (x, y) => { await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); };
    const load = async (width, height) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 }); await open("/no-time-to-die-lab/"); };

    const twins = `(() => { const ids = [...document.querySelectorAll("[id]")].map((e) => e.id); return ids.filter((d, i) => ids.indexOf(d) !== i); })()`;
    /* A fresh visit: nothing is clicked. The page's own clock runs only here. */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] }); await load(1280, 800); assert.equal(await focus(), "stage"); assert.equal(await run(`document.getElementById("sound").getAttribute("aria-pressed")`), "false");
    const t0 = Date.now(); while (await T("T.ui.drawn") < 3) { assert.ok(Date.now() - t0 < 15000, "the picture does not move"); await sleep(50); } await run("TAILORBIRD.freeze()"); assert.deepEqual(await run(twins), []);
    const f0 = await T("G.focus"); await key("Tab"); assert.equal(await focus(), "nearer"); await key("Enter"); assert.ok(await T("G.focus") > f0); assert.equal(await run("location.pathname"), "/no-time-to-die-lab/"); passed("the picture moves by itself; the first Tab and Enter turn the focus, not a link of the bar");

    /* The first patient by keyboard alone. */
    while (await T("W.patient().focus - G.focus") > 2) await key("ArrowRight"); await T("(T.skip(.8), 1)"); assert.equal(await step(), "look"); assert.equal(await focus(), "choose"); await key("Enter"); assert.match(await text("said"), /^No, in N 345/); await key("ArrowRight"); assert.equal(await T("W.here()"), "N 728"); assert.match(await run(`document.getElementById("z-touch").getAttribute("aria-label")`), /One mender swims while the others rest/); await key("Enter"); assert.equal(await step(), "wash"); assert.equal(await run(`document.getElementById("clean").hidden`), false); assert.equal(await focus(), "wash"); passed("one block after the other; the right one opens the cleaning screen, and the focus is on the next action");
    const a = await text("p1-log"); await key("Enter"); assert.equal(await T("G.washing"), true); assert.equal(await focus(), "wash"); await T("(T.skip(3), 1)"); assert.notEqual(await text("p1-log"), a); assert.equal(await step(), "lamp"); assert.equal(await focus(), "faster"); while (await T("W.slide()") !== 0) await key("Enter"); await T("(T.skip(.8), 1)"); assert.equal(await step(), "pick"); assert.equal(await focus(), "pick"); await key("Enter"); assert.match(await text("said"), /stands still/); for (let i = 0; i < 7; i++) await key("ArrowLeft"); for (let i = 0; i < 6; i++) await key("ArrowDown"); assert.match(await run(`document.getElementById("a-touch").getAttribute("aria-label")`), /Something moves under the cross/); await key("Enter"); assert.equal(await step(), "valve"); assert.equal(await text("c-v1"), "B 1.9"); passed("wash, lamp and cross by keyboard; the logs climb");
    assert.equal(await focus(), "more"); while (await T("!W.fits()")) await key("Enter"); await T("(T.skip(.6), 1)"); assert.equal(await step(), "try"); assert.equal(await focus(), "try"); await key("Enter"); await T("(T.skip(1.6), 1)"); assert.notEqual(await run(`document.getElementById("c-pulse").getAttribute("stroke-dasharray")`), "0 200"); await T("(T.skip(2), 1)"); assert.equal(await focus(), "write"); await key("Enter"); await T("(T.skip(4), 1)"); assert.equal(await step(), "mended"); assert.equal(await focus(), "home"); assert.match(await text("goal"), /all in step/); await key("Enter"); assert.equal(await text("k-s0"), "HOME"); assert.equal(await focus(), "next"); await key("Enter"); assert.deepEqual(await T("[G.p, G.step, T.ui.view]"), [1, "focus", "zoom"]); assert.equal(await focus(), "nearer"); passed("dial, trial and writing; the wing is mended and the next patient opens");

    /* The second patient by mouse. */
    { const [x, y] = await middle("z-touch"), f = await T("G.focus"); await mouse("mousePressed", x, y); await mouse("mouseMoved", x - 200, y); await mouse("mouseReleased", x - 200, y); assert.ok(await T("G.focus") < f); await T("(W.turnFocus(35), T.skip(.8), 1)"); const i = await T("W.blocks().indexOf(W.patient().odd)"), [bx, by] = await middle("block" + i); await press(bx, by); assert.equal(await T("W.here()"), "N 635"); await T(`(T.act("choose"), 1)`); const [wx, wy] = await middle("p1-touch"); await press(wx, wy); assert.equal(await T("G.washing"), true); await T("(T.skip(3), 1)"); const [rx, ry, rw] = await middle("p2-touch"), l = await T("G.lamp"); await press(rx - rw / 4, ry); assert.equal(await T("Bench.round(G.lamp - " + l + ")"), -.1); await T("(W.setLamp(1.8), T.skip(.8), 1)"); const [ax, ay, aw] = await middle("a-touch"), s = await T("W.patient().spot"); await press(ax + s.x * aw / 2, ay + s.y * aw / 2); assert.equal(await step(), "aim"); }
    { const [x, y] = await middle("c-one"); await press(x, y); assert.equal(await step(), "valve"); const [dx, dy, dw] = await middle("c-dial-b"); await mouse("mousePressed", dx + dw * .35, dy); await mouse("mouseMoved", dx + dw * .25, dy + dw * .25); await mouse("mouseReleased", dx + dw * .25, dy + dw * .25); assert.equal(await step(), "dry"); assert.equal(await focus(), "c-dial-b"); await run(`document.querySelector('#do [data-act="route"]').focus()`); await key("Enter"); assert.equal(await T("T.ui.view"), "valves"); for (const [v, n] of [[0, 2], [1, 3]]) { const [vx, vy] = await middle("valve" + v); for (let i = 0; i < n; i++) await press(vx, vy); } assert.equal(await T("W.fed()"), true); assert.equal(await step(), "valve"); assert.equal(await T("T.ui.view"), "check"); passed("picture, blocks, rings, dial and valves answer the mouse; current reaches the block"); }

    /* Around the screens, thread and tanks. */
    await key("5"); assert.equal(await T("T.ui.view"), "thread"); assert.match(await text("now"), /The work waits/); assert.equal(await focus(), "back"); await key("6"); await run(`document.getElementById("stir2").focus()`); await key("Enter"); assert.equal(await run(`document.getElementById("stir2").getAttribute("aria-pressed")`), "true"); await run(`document.getElementById("tab-tanks").focus()`); await key("Tab", "Tab", "Tab"); assert.equal(await focus(), "back"); await key("Enter"); assert.equal(await T("T.ui.view"), "check");
    await T(`(G.done = [0, 1], W.open(2), W.G.step = "thread", T.sync(), 1)`); assert.equal(await T("T.ui.view"), "thread"); await run(`document.querySelector('#do [data-act="ring"]').focus()`); await key("Enter"); assert.equal(await T("G.gaps[0]"), "ring"); assert.equal(await run(`document.getElementById("gap0-g").classList.contains("full")`), true); await key("Enter"); assert.match(await text("said"), /ring is too wide/); passed("six screens from the keys 1 to 6, and always a way back to the work");
    const n0 = await T("T.ui.drawn"); await key("h"); assert.equal(await run(`document.getElementById("hold").getAttribute("aria-pressed")`), "true"); await run(`TAILORBIRD.freeze(false)`); await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))"); const n1 = await T("T.ui.drawn"); await run("new Promise((r) => { let i = 12; const f = () => i-- ? requestAnimationFrame(f) : r(); f(); })"); assert.ok(n1 >= n0); assert.equal(await T("T.ui.drawn"), n1); passed("when nothing moves, nothing is drawn");

    /* Less motion and a narrow window. */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await load(360, 740); await run("TAILORBIRD.freeze()"); const d = await T("T.ui.drawn"); await T("(T.act('nearer'), 1)"); assert.ok(d < 8);
    for (const v of ["zoom", "clean", "check", "valves", "thread", "tanks"]) { await T(`(T.view("${v}"), 1)`); assert.ok(await run("document.documentElement.scrollWidth <= innerWidth"), v + " is too wide"); } await key("1"); assert.ok(await run(`[...document.querySelectorAll("#do button")].map((b) => b.getBoundingClientRect()).every((r) => r.height >= 44 && r.bottom <= innerHeight + 1)`));
    await T("(W.turnFocus(62), T.skip(.8), 1)"); const [cx, cy] = await run(`(() => { const r = document.querySelector('[data-act="show2"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); await press(cx, cy); assert.equal(await T("W.here()"), "N 728"); passed("360 px: no screen is too wide, the actions stay in reach; still pictures when less motion is asked for");
    await run(`document.getElementById("sound").click()`); assert.equal(await run(`document.getElementById("sound").getAttribute("aria-pressed")`), "true"); assert.deepEqual(problems, []); passed("sound only when asked for; no error in the console");
  });
  process.exit(0);
})().catch((e) => { console.error("FAIL", e.message, "\n" + (e.stack ?? "").split("\n").filter((l) => l.includes("test.js")).slice(0, 2).join("\n")); process.exit(1); });
