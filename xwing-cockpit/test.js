"use strict";
/* node xwing-cockpit/test.js
   First the rules and the picture, without a browser; then the page in one headless Chrome, with real keys, a real mouse
   and real touches. The flight is moved on by the test, so nothing waits for it. Needs Chrome. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { Flight, MARKS, HOME, PIERS, SIGN, axes, vec: { sub, add, len } } = require("./flight.js"), { View } = require("./view.js"), { Pic } = require("./paint.js");
let count = 0;
const done = (name) => { count++; console.log("ok   " + name); }, test = (name, f) => { f(); done(name); };
const go = (f, s, each) => { for (let i = 0; i < s * 30; i++) { f.step(1 / 30); if (each?.(f, i)) return true; } return false; };
const flight = () => { const f = new Flight(); f.start(); go(f, 2); return f; }, helped = (f, i) => { const d = f.step_.do; if (i % 15 === 0 && d && d !== "behind") f.act(); return f.state === "end"; };

test("the two radars tell the truth: ahead is the middle of F, behind the middle of R, right is right on both", () => {
  const f = flight(); f.p = [100, 200, 300]; f.yaw = 1.1; f.pitch = -.4; const [r, u, z] = axes(f.yaw, f.pitch), at = (a, b, c) => f.radar(add(add(add(f.p, r, a), u, b), z, c));
  for (const [q, side, x, y] of [[at(0, 0, 500), "F", 0, 0], [at(0, 0, -500), "R", 0, 0], [at(400, 0, 400), "F", .5, 0], [at(400, 0, -400), "R", .5, 0], [at(-300, 0, 1e-6), "F", -1, 0], [at(0, 300, -300), "R", 0, .5]]) { assert.equal(q.side, side); assert.ok(Math.abs(q.x - x) < 1e-6 && Math.abs(q.y - y) < 1e-6, JSON.stringify([q, x, y])); }
});
test("energy is shared: six parts whatever is asked, none above four", () => {
  const f = flight(); for (const k of "TTTTLGGGLLTLGGGG") { f.power(k); assert.equal(f.e.T + f.e.L + f.e.G, 6); for (const v of Object.values(f.e)) assert.ok(v >= 0 && v <= 4); }
  const g = flight(), top = g.topSpeed, far = g.reach; g.power("L"); assert.ok(g.reach > far); g.power("T"); g.power("T"); assert.ok(g.topSpeed > top);
});
test("a tug left out of the light stops and says so; near again she follows", () => {
  const f = flight(); f.setThrottle(3); assert.ok(go(f, 60, () => f.tug.follows === null)); assert.equal(f.lost, 1); assert.match(f.message.text, /lost your light/); assert.equal(f.step_.label, "Turn to DABCHICK"); go(f, 5); assert.ok(len(f.tug.v) < 2);
  assert.ok(f.flare()); go(f, .1); assert.equal(f.tug.follows, "you"); assert.equal(f.flares, 3);
});
test("the sight: green for 1.1 s or more, yellow for 1.4 s or more, and then it waits for the tug", () => {
  const f = flight(), time = { green: 0, yellow: 0 }; f.tug.p = [0, 0, -900]; f.tug.slow = 99; f.power("L"); assert.ok(go(f, 60, () => { if (f.sight) time[f.sight.phase] += 1 / 30; return time.yellow > 1.6; })); assert.ok(time.green >= 1.1 && time.green < 1.4, String(time.green));
  assert.equal(f.passed, 0); assert.match(f.message.text, /waits for DABCHICK/); f.setThrottle(0); assert.ok(go(f, 60, () => f.passed === 1)); assert.ok(len(sub(f.tug.p, MARKS[0].p)) < SIGN + 250); assert.equal(f.chosen, "dice");
  const g = flight(); g.p = [0, 0, 700]; g.tug.p = [0, 0, 600]; g.sight = null; g.cells = 4; let y = 0; go(g, 20, () => { if (g.sight?.phase === "yellow") y += 1 / 30; return g.passed; }); assert.ok(y >= 1.4 && y < 1.7, String(y));
});
test("who is behind you: a stray draws her away; a stronger lamp keeps her; the sight sends the stray home", () => {
  const led = flight(); led.setThrottle(2); led.sendStray("TEASEL 4", 1); assert.ok(go(led, 40, () => led.stray?.mode === "lead")); assert.equal(led.tug.follows, "stray"); assert.equal(led.step_.do === "stray", false, "the button does not give it away");
  led.known = {}; assert.equal(led.name(led.tug), "UNKNOWN"); led.pick("tug"); assert.equal(led.name(led.tug), "DABCHICK"); assert.equal(led.step_.do, "stray"); led.act(); led.setThrottle(3); assert.ok(go(led, 40, () => led.stray?.mode === "leave")); go(led, 20); assert.equal(led.stray, null);
  const kept = flight(); kept.power("L"); kept.power("L"); go(kept, 5); kept.sendStray("TEASEL 4", 1); assert.ok(go(kept, 60, () => kept.stray?.mode === "leave")); assert.equal(kept.lost, 0);
});
test("a name holds for twenty seconds", () => { const f = flight(); f.chosen = "candle"; assert.ok(f.named(f.tug)); go(f, 21); assert.equal(f.name(f.tug), "UNKNOWN"); assert.ok(f.behind()); assert.match(f.message.text, /^Nearest behind you: DABCHICK, 0\.\d\d km, on your lamp\.$/); });
test("hail: the guard on the right side holds it, the wrong side does not", () => {
  for (const from of [0, 1]) for (const [guard, knocks] of [["FR"[from], 0], ["RF"[from], 1]]) { const f = flight(); f.setThrottle(1); f.setGuard(guard); f.chosen = null; go(f, 14); f.sendHail(from); assert.ok(go(f, 40, () => !f.hail)); assert.equal(Math.min(1, f.knocks), knocks, `${from} ${guard}`); }
});
test("with Enter alone the flight comes home; without time it ends too; nothing after the end moves for ever", () => {
  const f = flight(); assert.ok(go(f, 480, helped)); assert.ok(f.home); assert.equal(f.passed, 5); assert.match(f.message.text, /^Passed\./); go(f, 30); assert.equal(f.moving, false); assert.ok(len(sub(f.tug.p, f.p)) < 400, "she is there");
  const late = flight(); late.clock = 1; go(late, 3); assert.equal(late.home, false); assert.match(late.message.text, /0 of 5/); assert.equal(late.step_.do, "again");
  for (const a of [f, late]) for (const t of a.log) assert.ok(t.length <= 79, "fits in the line: " + t);
});
test("no pier stands on the way between two marks, and one that is hit pushes the ship out", () => {
  const way = [[0, 0, 0], ...MARKS.map((m) => m.p), HOME.p]; for (let i = 0; i + 1 < way.length; i++) for (let k = 0; k <= 60; k++) { const f = new Flight(); f.state = "fly"; f.p = add(way[i], sub(way[i + 1], way[i]), k / 60); const was = [...f.p]; f.fly(0, [0, 0]); assert.deepEqual(f.p, was, `leg ${i}`); }
  const f = flight(); f.p = [...PIERS[0].p]; f.step(1 / 30); assert.ok(len(sub(f.p, PIERS[0].p)) > 20);
});
test("the picture: few colours, every sign of every text drawn", () => {
  const v = new View(), f = flight(); f.setThrottle(2); go(f, 8); const p = v.draw(f).px, colours = new Set(p); assert.ok(colours.size > 40 && colours.size <= 256, String(colours.size)); assert.ok(!colours.has(0), "no hole");
  for (const ch of new Set(f.log.join("") + "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789:/.,-?!'")) if (ch !== " ") { const q = new Pic(20, 20); q.text(ch, 4, 4, 1); assert.ok(q.px.some(Boolean), ch); }
});

const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), src = ["index.html", "style.css", "paint.js", "shapes.js", "flight.js", "view.js", "app.js"].map(read).join("\n").replace(/docs\/xwing-cockpit\.\w+/g, "");
test("nothing of the game in the interface, no request to another place, sound off", () => {
  for (const n of ["star ?wars", "x-?wing", "[ay]-wing", "lucas", "totally games", "rebel", "empire", "imperial", "alliance", "\\btie\\b", "\\bbeta\\b", "\\bzeta\\b", "\\bpsi\\b", "skywalker", "farlander", "death star", "yavin", "proving ground", "eject", "torpedo", "laser", "\\bkill", "destroy", "enemy"]) assert.doesNotMatch(src, new RegExp(n, "i"), n);
  assert.doesNotMatch(src, /https?:\/\/|fetch\(|XMLHttp|import\(|@import|refs\/|compare\//); assert.match(read("index.html"), /id="sound" aria-pressed="false"/);
});

/* ---------- the page ---------- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs");
  const giveUp = setTimeout(() => { console.error("FAIL Chrome did not answer in 50 s"); process.exitCode = 1; process.emit("SIGTERM"); }, 50000); giveUp.unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const CODES = { Enter: 13, Tab: 9, " ": 32, ArrowRight: 39, ArrowUp: 38 }, code = (k) => CODES[k] ?? k.toUpperCase().charCodeAt(0);
    const down = (k) => send("Input.dispatchKeyEvent", { type: "keyDown", key: k, windowsVirtualKeyCode: code(k), text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }), up = (k) => send("Input.dispatchKeyEvent", { type: "keyUp", key: k, windowsVirtualKeyCode: code(k) });
    const key = async (...ks) => { for (const k of ks) { await down(k); await up(k); } };
    const F = (e) => run(`LONGSPUR.F.${e}`), focus = () => run("document.activeElement.id"), inside = () => run("document.querySelector('main').contains(document.activeElement)");
    const until = async (e) => { for (let i = 0; i < 400; i++) { if (await run(e)) return; await new Promise((r) => setTimeout(r, 15)); } throw new Error("never: " + e); };
    const at = (x, y, el = "screen", w = 640, h = 480) => run(`(() => { const r = document.getElementById("${el}").getBoundingClientRect(); return [r.x + r.width * ${x / w}, r.y + r.height * ${y / h}]; })()`);
    const mouse = (type, [x, y]) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 }), click = async (x, y) => { const p = await at(x, y); await mouse("mousePressed", p); await mouse("mouseReleased", p); };
    await send("Emulation.setDeviceMetricsOverride", { width: 1000, height: 640, deviceScaleFactor: 1, mobile: false });

    /* the page's own clock, once */
    await open("/xwing-cockpit/"); assert.equal(await focus(), "stage"); await key("Enter"); assert.equal(await run("location.pathname"), "/xwing-cockpit/"); await until("LONGSPUR.F.t > .05"); await key("p"); assert.ok(await run("LONGSPUR.paused")); const still = await F("t"); await until("LONGSPUR.pictures > 2"); assert.equal(await F("t"), still);
    done("a fresh visit, no click: Enter casts off, time runs, P stops it");

    await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.LONGSPUR_HOLD = true;" }); await open("/xwing-cockpit/");
    await key("Tab"); assert.equal(await focus(), "go"); assert.ok(await inside()); await key("Enter"); assert.equal(await F("state"), "jump"); assert.equal(await focus(), "go"); assert.ok(await inside()); await run("LONGSPUR.advance(2)"); assert.equal(await F("state"), "fly"); done("a fresh visit, no click: the first Tab and Enter act inside the tribute (document.activeElement)");

    await run("LONGSPUR.advance(1)"); await key("w", "l", "f"); assert.deepEqual(await run("[LONGSPUR.F.throttle, LONGSPUR.F.e.L, LONGSPUR.F.guard]"), [2, 3, "F"]); await until("document.querySelector('[data-do=F]').getAttribute('aria-pressed') === 'true'");
    await down("ArrowRight"); await run("LONGSPUR.advance(1)"); await up("ArrowRight"); const yaw = await F("yaw"); assert.ok(yaw > .4, String(yaw)); await run("LONGSPUR.advance(1)"); assert.ok(await F("yaw") - yaw < .25, "it stops turning"); await until("document.getElementById('go').textContent.startsWith('Turn to CANDLE')"); await key("Enter"); await run("LONGSPUR.advance(3)"); assert.ok(await run("LONGSPUR.F.off(LONGSPUR.F.mark)") < .05);
    await key("q"); assert.equal(await F("chosen"), "tug"); await until("/Nearest behind you: DABCHICK/.test(document.getElementById('say').textContent)"); await key("v"); assert.equal(await run("LONGSPUR.page"), "score"); done("keys: throttle, energy, guard, steering, the way back to the mark, and who is behind");

    await click(592, 60); assert.equal(await F("chosen"), "tug"); await click(47, 48); assert.equal(await F("chosen"), "candle"); await click(334, 431); assert.equal(await F("throttle"), 3); await click(454, 300); assert.equal(await F("e.G"), 3); await click(205, 378); assert.equal(await F("guard"), "R"); await click(320, 271); assert.equal(await F("flares"), 3);
    const from = await at(300, 120), before = await F("pitch"); await mouse("mousePressed", from); await mouse("mouseMoved", [from[0], from[1] - 80]); await run("LONGSPUR.advance(1)"); await mouse("mouseReleased", [from[0], from[1] - 80]); assert.ok(await F("pitch") > before + .2); assert.deepEqual(await run("LONGSPUR.stick"), [0, 0]); done("mouse: radars, throttle, energy, guard and flares on the panel; a pull on the window steers");

    /* to the end, with Enter alone */
    await run("document.getElementById('again').click()"); assert.equal(await focus(), "stage"); await key("Enter"); await run("LONGSPUR.advance(2)");
    for (let i = 0; i < 400 && await F("state") !== "end"; i++) { const d = await run("(() => { const L = LONGSPUR; for (let k = 0; k < 600; k++) { L.F.step(1 / 30); const d = L.F.step_.do; if (d && d !== 'behind') return d; } return ''; })()"); if (d && d !== "again") await key("Enter"); }
    assert.equal(await F("home"), true); await run("LONGSPUR.advance(20)"); assert.equal(await run("document.getElementById('go').firstChild.data"), "Fly again "); assert.match(await run("document.getElementById('say').textContent"), /^Passed/);
    await run("window.LONGSPUR_HOLD = false; LONGSPUR.command('page')"); await until("(async () => { const n = LONGSPUR.pictures; await new Promise((r) => setTimeout(r, 120)); return LONGSPUR.pictures === n; })()"); await run("window.LONGSPUR_HOLD = true"); done("keys: with Enter the flight comes home; at rest nothing is drawn");
    await run("document.getElementById('go').focus()"); await key("Enter"); assert.equal(await F("state"), "ready"); assert.equal(await focus(), "go"); done("Enter flies again, and the keyboard is never lost");

    /* 360 px, fingers, less motion */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await open("/xwing-cockpit/");
    const tap = async ([x, y]) => { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    assert.deepEqual(await run("[document.documentElement.scrollWidth, [...document.querySelectorAll('main button')].filter((b) => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > 360 || r.height < 44 || b.scrollWidth > b.clientWidth; }).map((b) => b.textContent)]"), [360, []]); assert.ok(await run("document.getElementById('go').getBoundingClientRect().bottom < 740"));
    await tap(await at(50, 20, "go", 100, 40)); await until("LONGSPUR.F.state === 'jump'"); const view = "(() => { let n = 7; for (const x of LONGSPUR.view.pic.px.subarray(0, 640 * 200)) n = (n * 31 + x) | 0; return n; })()"; await run("LONGSPUR.advance(.4)"); const one = await run(view); await run("LONGSPUR.advance(.4)"); assert.equal(await run(view), one, "no streaks"); await run("LONGSPUR.advance(1.5)");
    await tap(await at(312, 59, "close", 360, 118)); await until("LONGSPUR.F.chosen === 'tug'"); done("360 px, fingers, less motion: everything fits, the radar below the picture answers, the stars stand still");
    assert.deepEqual(problems, []); done("no error in the console and no request to another place");
  });
  clearTimeout(giveUp); console.log(`${count} tests passed`);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
