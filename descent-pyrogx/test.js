"use strict";
/* node descent-pyrogx/test.js
   First the mine, the rules and the picture, without a browser; then the page in one headless Chrome, with real keys, a real
   mouse and real touches. The flight is moved on by the test, so nothing waits for it. Needs Chrome. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { skarn, V } = require("./mine.js"), { Flight, TINT } = require("./flight.js"), { View, PER } = require("./view.js"), { LETTERS, wrap } = require("./pic.js"), { len, sub, dot, add, unit } = V;
let count = 0; const done = (name) => { count++; console.log("ok   " + name); }, test = (name, f) => { f(); done(name); }, D = 1 / 30;
const mine = skarn(), P = mine.at, ALL = ["blue", "yellow", "red"], fresh = () => { const f = new Flight(mine); f.act(); f.act(); return f; }, go = (f, s, stick = {}, until) => { for (let i = 0; i < s * 30; i++) { f.step(D, stick); if (until?.(f)) return true; } return !until; };
const put = (f, id, to, back = .5) => { f.at = id; f.p = V.lerp(mine.rooms[id].mid, mine.gate(id, 0), back); const z = unit(sub(to, f.p)), [r, u] = f.across(z); Object.assign(f, { f: z, r, u, v: [0, 0, 0], goalAt: -1 }); };
const helped = (f, i) => { const d = f.next.do; if (i % 15 === 0 && d !== "stop" && d !== "again") f.act(); return f.state === "home"; };

test("the mine: rooms joined from both sides, none inside another, every pass needed to go on", () => {
  for (const r of mine.rooms) { r.join.forEach((b) => { if (b >= 0) assert.ok(mine.rooms[b].join.includes(r.id)); }); for (const b of mine.rooms) if (!mine.near(r.id, 2).has(b.id)) assert.ok(mine.depth(r.mid, b.id) < -1, `${r.id} in ${b.id}`); }
  const can = (to, ...passes) => !!mine.route(P.lock, P[to], passes); assert.ok(can("niche1")); assert.ok(!can("niche2")); assert.ok(can("niche2", "blue") && can("niche3", "blue") && !can("winch", "blue")); assert.ok(can("winch", "blue", "yellow") && !can("niche5", "blue", "yellow")); assert.ok(can("niche5", ...ALL));
});
test("with Enter alone all five come out, and the report is right", () => {
  const f = fresh(); let n = 0, done_ = false; const tools = new Set(); for (; n < 30 * 400 && !done_; n++) { const d = f.next.do; if (["rock", "steam", "hauler"].includes(d)) tools.add(d); done_ = helped(f, n); f.step(D); } assert.equal(f.state, "home"); assert.equal(f.out.length, 5); assert.deepEqual([...tools].sort(), ["hauler", "rock", "steam"]); assert.equal(f.lost, 0); assert.deepEqual(f.passes, ALL);
  for (const t of f.log) for (const ch of t) assert.ok(ch === " " || LETTERS[ch], `no letter ${ch} in ${t}`); const v = new View(); v.draw(f); assert.match(v.words(f), /ALL FIVE ARE OUT AFTER 1 MIN \d\d S: ODILE MARSH/); assert.equal(f.next.do, "again");
});
test("free flight: every key moves the ship along its own axis, and it rolls right round", () => {
  for (const [stick, axis] of [[{ ahead: 1 }, "f"], [{ side: 1 }, "r"], [{ lift: 1 }, "u"]]) for (const k of [1, -1]) { const f = fresh(), a = f[axis], from = [...(f.p = [0, 0, 10])], s = {}; for (const x in stick) s[x] = k; go(f, .3, s); const d = sub(f.p, from); assert.ok(dot(d, a) * k > 1 && len(sub(d, V.mul(a, dot(d, a)))) < .2, axis + k); }
  const f = fresh(); let down = false; go(f, 5, { roll: 1 }, (g) => { down ||= g.u[1] < -.9; return down && g.u[1] > .9; }); assert.ok(down && f.u[1] > .9); go(f, .5, { roll: 1 }); go(f, 4); assert.ok(f.u[1] > .99, "it rights itself"); go(f, 1.2, { pitch: 1 }); assert.ok(f.f[1] > .9, "straight up");
});
test("the ship never leaves the mine, whatever the stick does", () => {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1; const f = fresh(); f.passes = [...ALL]; f.rocks = []; for (const id of [P.lock, P.g1[2], P.head, P.hot, P.chimney[4]]) { put(f, id, mine.gate(id, 1)); for (let i = 0; i < 9; i++) { const s = { yaw: rnd(), pitch: rnd(), roll: rnd(), ahead: 1, side: rnd() * 2, lift: rnd() * 2 }; go(f, 1.2, s); f.field = 141; assert.ok(mine.locate(f.p, f.at, .3) >= 0); assert.ok(Math.min(...mine.rooms[f.at].walls.map(([a, , , w]) => dot(mine.rooms[f.at].planes[w].n, sub(f.p, a)))) > .2, `room ${f.at}`); } }
});
test("a door without its pass stays shut and says so; with it, it opens", () => {
  const f = fresh(); put(f, P.works, mine.gate(P.d1, 1), .2); go(f, 3, { ahead: 1 }); assert.match(f.log.at(-1), /WANTS THE BLUE PASS/); assert.ok(!P.g2.includes(f.at)); f.passes = ["blue"]; put(f, P.works, mine.gate(P.d1, 1), .2); go(f, 3, { ahead: 1 }); assert.ok(P.g2.includes(f.at) || f.at === P.d1, String(f.at)); assert.equal(mine.doors[0].open, 1);
});
test("a hit: the field goes down and the red fades in 1.2 to 2 s, as measured; an empty field ends nothing", () => {
  const f = fresh(), h = f.haulers[0]; put(f, P.road[1], mine.gate(P.road[1], 1)); h.p = add(f.p, f.f, 5); h.room = f.at; assert.ok(go(f, 4, {}, (g) => g.field < 141)); assert.ok(f.shade[0] > 100 && f.shade[1] === 0); h.state = "asleep"; let t = 0; while (f.shade) { f.step(D); t += D; } assert.ok(t > 1.2 && t < 2, String(t)); assert.ok(TINT.violet.long < TINT.yellow.long);
  f.people[0].state = "aboard"; f.safe = P.hot; f.field = 3; f.sore = 0; f.knockShip(9, [0, 0, 0]); assert.equal(f.field, 60); assert.equal(f.at, P.hot); assert.equal(f.aboard.length, 1); assert.equal(f.state, "fly");
});
test("steam stops for a moment or for foam; two tones and a hauler sleeps; the cutter opens the rock; a flare gives light", () => {
  const f = fresh(), s = f.pipes[0]; f.passes = ["blue"]; put(f, P.steam[0], s.c, 0); let on = 0, off = 0; go(f, 7.6, {}, () => { s.on ? on++ : off++; return false; }); assert.ok(on > 80 && off > on); f.act(); assert.equal(f.job.kind, "steam"); assert.ok(go(f, 9, {}, () => s.shut)); assert.equal(f.counts.FOAM, 4);
  const g = fresh(), h = g.haulers[0]; put(g, P.road[1], mine.gate(P.road[1], 1), .8); h.p = add(g.p, g.f, 20); h.room = mine.locate(h.p, g.at); g.act(); assert.equal(g.job.kind, "hauler"); assert.ok(go(g, 12, {}, () => h.state === "asleep")); assert.equal(h.hushed, 2); assert.equal(g.field, 141);
  const k = fresh(); k.passes = ["blue"]; put(k, P.g2[1], k.rocks[2].p, .9); const n = k.rocks.length; go(k, 3, { fire: 1 }); assert.ok(k.rocks.length < n); assert.ok(k.cells < 142); k.pick("FLARE"); go(k, .5); assert.ok(k.drop()); go(k, 2); assert.equal(k.lights.length, 1); assert.equal(k.counts.FLARE, 19);
});
test("people can be brought out in parts; the field and the cells are filled in the lock", () => { const f = fresh(); f.people[0].state = "aboard"; f.field = 20; f.cells = 5; f.step(D); assert.equal(f.out.length, 1); assert.equal(f.state, "fly"); assert.match(f.log.at(-1), /ODILE OUT\. 4 STILL KNOCKING/); assert.ok(f.field >= 141 && f.cells >= 142); });
test("the panel: bars empty from the outside in, a dark orb when the field is weak, lamps, plate, red over all", () => {
  const f = fresh(), v = new View(), at = (x, y) => v.draw(f).px[y * 320 + x]; f.t = 9; f.lines = []; f.cells = 142; const full = [at(80, 135), at(125, 135), at(244, 135)]; f.cells = 50; assert.equal(at(80, 135), 0xff000000); assert.equal(at(244, 135), 0xff000000); assert.equal(at(125, 135), full[1]);
  const bright = at(147, 170) & 255; f.field = 38; assert.ok((at(147, 170) & 255) < bright * .7); f.passes = ["red"]; assert.equal(at(50, 177) & 0xffffff, 0x0000cc); const dark = at(30, 190) & 255; f.colour("red"); assert.ok((at(30, 190) & 255) > dark + 110);
  f.passes = []; assert.ok(f.goal.who); let lit = 0; for (let i = 0; i < 150; i++) { f.t += D; lit += f.knock; } assert.ok(lit > 15 && lit < 100); for (const t of f.log) for (const l of wrap(t, 208)) assert.ok(l.length); assert.equal(PER, 31);
});
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), src = ["index.html", "style.css", "pic.js", "panel.js", "mine.js", "eye.js", "flight.js", "view.js", "app.js"].map(read).join("\n").replace(/docs\/descent-pyrogx\.\w+/g, "");
test("nothing of the game in the interface, no request to another place, sound off", () => {
  for (const n of ["\\bdescent\\b", "parallax", "interplay", "pyro", "ptmc", "material defender", "\\blaser", "plasma", "vulcan", "spreadfire", "concussion", "homing", "missile", "\\block:", "\\bscore", "\\blives\\b", "\\bkill", "enemy", "weapon", "reactor", "hostage", "neptune", "venus", "triton", "pluto"]) assert.doesNotMatch(src, new RegExp(n, "i"), n);
  assert.doesNotMatch(src, /https?:\/\/|fetch\(|XMLHttp|import\(|@import|refs\/|compare\//); assert.match(read("index.html"), /id="sound" aria-pressed="false"/);
});

/* ---------- the page ---------- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"); const giveUp = setTimeout(() => { console.error("FAIL Chrome did not answer in 50 s"); process.exitCode = 1; process.emit("SIGTERM"); }, 50000); giveUp.unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const CODES = { Enter: 13, Tab: 9, " ": 32, ArrowRight: 39 }, code = (k) => CODES[k] ?? k.toUpperCase().charCodeAt(0);
    const down = (k) => send("Input.dispatchKeyEvent", { type: "keyDown", key: k, windowsVirtualKeyCode: code(k), text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }), up = (k) => send("Input.dispatchKeyEvent", { type: "keyUp", key: k, windowsVirtualKeyCode: code(k) }), key = async (...ks) => { for (const k of ks) { await down(k); await up(k); } };
    const F = (e) => run(`SHAFTLINE.F.${e}`), focus = () => run("document.activeElement.id"), inside = () => run("document.querySelector('main').contains(document.activeElement)"), until = async (e) => { for (let i = 0; i < 400; i++) { if (await run(e)) return; await new Promise((r) => setTimeout(r, 15)); } throw new Error("never: " + e); };
    const at = (x, y, el = "#screen", w = 320, h = 200) => run(`(() => { const r = document.querySelector("${el}").getBoundingClientRect(); return [r.x + r.width * ${x / w}, r.y + r.height * ${y / h}]; })()`), mouse = (type, [x, y]) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 }), click = async (...a) => { const p = await at(...a); await mouse("mousePressed", p); await mouse("mouseReleased", p); };
    await send("Emulation.setDeviceMetricsOverride", { width: 900, height: 520, deviceScaleFactor: 1, mobile: false });

    /* the page's own clock, once */
    await open("/descent-pyrogx/"); assert.equal(await focus(), "stage"); await key("Enter"); assert.equal(await F("state"), "sheet"); await key("Enter"); assert.equal(await F("state"), "fly"); assert.equal(await run("location.pathname"), "/descent-pyrogx/"); await until("SHAFTLINE.F.t > .1"); await key("p"); assert.ok(await run("SHAFTLINE.paused")); const n = await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(SHAFTLINE.pictures))))"), t = await F("t"); await run("new Promise((r) => { let i = 0; const f = () => ++i > 8 ? r() : requestAnimationFrame(f); f(); })"); assert.equal(await run("SHAFTLINE.pictures"), n); assert.equal(await F("t"), t);
    done("a fresh visit, no click: Enter, Enter and the ship flies; P stops it and nothing more is drawn");

    await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.SHAFTLINE_HOLD = true;" }); await open("/descent-pyrogx/");
    await key("Tab"); assert.equal(await focus(), "go"); assert.ok(await inside()); await key("Enter"); assert.equal(await F("state"), "sheet"); assert.equal(await focus(), "go"); await key("Enter"); assert.equal(await F("state"), "fly"); await key("Enter"); assert.equal(await F("auto"), true); assert.equal(await focus(), "go"); assert.ok(await inside()); done("a fresh visit, no click: the first Tab and Enter act inside the tribute (document.activeElement)");

    await down("w"); await run("SHAFTLINE.advance(.5)"); assert.equal(await F("auto"), false); assert.ok(await F("p[2]") > 9); await up("w"); await down("ArrowRight"); await run("SHAFTLINE.advance(.3)"); await up("ArrowRight"); assert.ok(await F("f[0]") > .1); await key("2", "4"); assert.deepEqual([await F("tool"), await F("store")], ["HUSH", "FOAM"]); await key("1"); await run("document.getElementById('stage').focus()"); const cells = await F("cells"); await key(" "); assert.equal(await F("cells"), cells - 1); await key("x"); done("keys: ahead takes the stick back, turn, tools, stores, one press of Space is one use");

    await run("SHAFTLINE.advance(1)"); await click(90, 170); assert.equal(await F("tool"), "HUSH"); await click(230, 170); assert.equal(await F("store"), "FLARE"); const a = await at(160, 60), yaw = await F("f[0]"); await mouse("mousePressed", a); await mouse("mouseMoved", [a[0] + 120, a[1]]); await run("SHAFTLINE.advance(.4)"); assert.ok(await F("f[0]") > yaw + .1); await mouse("mouseReleased", a); assert.deepEqual(await run("SHAFTLINE.stick()"), {}); await run("SHAFTLINE.advance(1)"); const c2 = await F("cells"); await click(160, 60); assert.equal(await F("cells"), c2 - 2);
    const ahead = await at(50, 50, "[data-hold=ahead]", 100, 100); await mouse("mousePressed", ahead); assert.deepEqual(await run("SHAFTLINE.stick()"), { ahead: 1 }); await run("SHAFTLINE.advance(.1)"); await mouse("mouseReleased", ahead); assert.deepEqual(await run("SHAFTLINE.stick()"), {}); done("mouse: the two screens change, a drag steers, a tap uses the tool, a button held flies");

    /* the end, with the focus on a key that goes dead */
    await run("document.querySelector('[data-hold=ahead]').focus(); { const F = SHAFTLINE.F; for (const p of F.people) p.state = 'aboard'; F.at = F.m.at.lock; F.p = [0, 0, 7]; } SHAFTLINE.advance(.1)"); assert.equal(await F("state"), "home"); assert.equal(await focus(), "go"); await key("Enter"); assert.equal(await F("state"), "call"); assert.equal(await focus(), "go"); done("home: the focus goes to the next step, never to the body, and Enter starts again");

    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await open("/descent-pyrogx/");
    const tap = async ([x, y]) => { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }; await tap(await at(50, 20, "#go", 100, 40)); await until("SHAFTLINE.F.state === 'sheet'"); await tap(await at(50, 20, "#go", 100, 40)); await until("SHAFTLINE.F.state === 'fly'"); await run("SHAFTLINE.advance(.1)");
    assert.deepEqual(await run("[document.documentElement.scrollWidth, [...document.querySelectorAll('main button')].filter((b) => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > 360 || r.height < 44 || b.scrollWidth > b.clientWidth; }).map((b) => b.textContent)]"), [360, []]); assert.ok(await run("document.getElementById('go').getBoundingClientRect().bottom < 740")); assert.match(await run("document.getElementById('read').textContent"), /Aboard 0\/5 · field 141/);
    await tap(await at(50, 45, "#close", 240, 68)); await until("SHAFTLINE.F.tool === 'HUSH'"); const soft = await run("(() => { const S = SHAFTLINE, F = S.F, red = () => S.view.pic.px[190 * 320 + 30] & 255; F.lines = []; S.draw(); const a = red(); F.colour('red'); S.draw(); return red() - a; })()"); assert.ok(soft > 20 && soft < 60, String(soft)); done("360 px, fingers, less motion: everything fits, the panel below the picture answers, the red is soft");
    assert.deepEqual(problems, []); done("no error in the console and no request to another place");
  });
  clearTimeout(giveUp); console.log(`${count} tests passed`);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
