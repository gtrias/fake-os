"use strict";
/* The evening without a browser: the chance, the calls, consequences, the red screen, the map. Then one headless Chrome,
   with the clock of the page moved by hand: a first visit by keyboard, a call by mouse, 360 px by touch.
   Run: node dispatch-sdn/test.js */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { CITY, GLASS } = require("./city.js"), { PEOPLE } = require("./people.js"), { CALLS, ENDINGS } = require("./calls.js"), { DESK } = require("./desk.js"), { LINE } = require("./line.js");
const step = async (name, f) => { await f(); console.log("ok   " + name); };
const teams = (l, n) => (n === 1 ? l.map((i) => [i]) : teams(l, n - 1).flatMap((c) => l.filter((i) => l.indexOf(i) > l.indexOf(c.at(-1))).map((i) => [...c, i])));
const ids = PEOPLE.map((p) => p.id), upTo = (l, n) => Array.from({ length: Math.min(n, l.length) }, (_, i) => teams(l, i + 1)).flat();

/* One evening by somebody who reads every call as `pick` says and sends the best free team for that reading. */
function live(number, pick, after = () => {}) {
  const E = DESK.evening(number);
  for (let i = 0; i < 4000 && !E.over; i++) {
    for (const c of E.waiting()) {
      if (c.state === "report") { E.result(c.id); after(E, c); continue; }
      const free = E.crew.filter((p) => p.state === "free").map((p) => p.id), k = pick(c); if (!free.length) continue;
      const [, team] = upTo(free, c.slots).map((t) => [DESK.chance(E.need(c, k), DESK.together(t, c.read[k].fits)) - t.length * .02, t]).sort((a, b) => b[0] - a[0])[0];
      E.read(c.id, k); for (const p of team) assert.equal(E.pick(c.id, p), ""); assert.ok(E.send(c.id));
    }
    if (E.storm()) E.weathered(true); E.step(.5);
  }
  assert.ok(E.over, "the evening ends"); return E;
}

async function rules() {
  await step("the chance is the covered part of the pale figure, and the marker falls there as often", () => {
    assert.equal(DESK.chance([3, 4, 1, 5, 2], [3, 4, 1, 5, 2]), 1); assert.equal(DESK.chance([2, 2, 2, 2, 2], [5, 5, 5, 5, 5]), 1);
    assert.ok(Math.abs(DESK.chance([4, 4, 4, 4, 4], [2, 2, 2, 2, 2]) - .25) < 1e-9, "half as long on every spoke is a quarter");
    let s = 7; const d = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [p, q] of [[[5, 1, 4, 2, 3], [2, 4, 3, 5, 1]], [[1, 5, 1, 5, 1], [4, 2, 3, 1, 5]]]) { let all = 0, hit = 0; while (all < 20000) { const x = d() * 10 - 5, y = d() * 10 - 5; if (DESK.inside(p, x, y)) { all += 1; if (DESK.inside(q, x, y)) hit += 1; } } assert.ok(Math.abs(hit / all - DESK.chance(p, q)) < .015, `${hit / all} is not ${DESK.chance(p, q)}`); }
  });
  await step("every call can be helped for sure by its own number of neighbours, but not by a wrong reading as well", () => {
    for (const call of CALLS) for (const c of [call, ...(call.other ? [{ ...call, ...call.other }] : [])]) {
      const under = (k, t) => DESK.chance(c.read[c.truth].need, DESK.together(t, c.read[c.truth].fits)), best = (k) => upTo(ids, c.slots).map((t) => [DESK.chance(c.read[k].need, DESK.together(t, c.read[k].fits)) - t.length * .02, t]).sort((a, b) => b[0] - a[0])[0][1];
      assert.equal(c.read.length, 3); assert.equal(c.tape.length, 3); assert.ok(under(c.truth, best(c.truth)) > .96, c.id); for (const k of [0, 1, 2]) if (k !== c.truth) assert.ok(under(k, best(k)) < .9, `${c.id}: reading ${k} is as good`);
    }
  });
  await step("who listens helps nearly everybody; who guesses does not", () => {
    const good = [1, 2, 3, 4, 5].map((n) => live(n, (c) => c.truth).helped), blind = [1, 2, 3, 4, 5].map((n) => live(n, (c) => (c.truth + 1) % 3).helped);
    assert.ok(Math.min(...good) >= 9, String(good)); assert.ok(blind.reduce((a, b) => a + b) < good.reduce((a, b) => a + b) * .75, String(blind)); assert.equal(ENDINGS.at(-1)[0], 0);
  });
  await step("an earlier answer changes a later call", () => {
    const heard = (truth) => { const E = live(1, (c) => (c.id === "organ" ? truth : c.truth)); return [E.call("organ").good, E.call("speech").tape[0], E.call("speech").ease]; }, yes = heard(0);
    assert.equal(yes[0], true); assert.match(yes[1], /organ is lovely/); assert.equal(yes[2], 1);
    const E = DESK.evening(1); for (let i = 0; i < 400; i++) E.step(.5); assert.equal(E.call("organ").missed, true); assert.match(E.call("speech").tape[0], /No organ/); assert.equal(E.call("speech").ease, -1); assert.match(E.call("cat").end, /Nobody else came/);
  });
  await step("nobody is in two places: a full call, a neighbour away, a call without a reading", () => {
    const E = DESK.evening(1); E.step(1); assert.equal(E.send("cat"), false); assert.equal(E.pick("cat", "dot"), ""); assert.equal(E.send("cat"), false, "no reading yet"); assert.equal(E.pick("cat", "bram"), "full"); E.read("cat", 1); assert.ok(E.send("cat"));
    for (let i = 0; i < 50; i++) E.step(.5); assert.equal(E.pick("keys", "dot"), "out"); assert.equal(E.result("keys"), null, "no result before they are there");
    while (E.call("cat").state !== "report") E.step(.5); E.result("cat"); assert.equal(E.pick("keys", "dot"), "back"); while (E.who("dot").state !== "rest") E.step(.5); assert.equal(E.pick("keys", "dot"), "rest"); while (E.who("dot").state === "rest") E.step(.5); assert.equal(E.who("dot").state, "free");
  });
  await step("the red screen: gates, the way out, the surge", () => {
    for (let n = 1; n < 30; n++) { const L = LINE.start(n); L.press("ArrowRight"); assert.equal(L.go("e"), false, "the gate is shut"); for (const a of L.gate().arrows) assert.ok(L.press(a)); for (const k of ["e", "f", "g", "h"]) assert.ok(L.go(k)); for (const a of L.gate().arrows) L.press(a); assert.ok(L.press("ArrowRight")); assert.ok(L.press("ArrowRight")); assert.equal(L.end, "held"); assert.equal(L.behind, 3); }
    const L = LINE.start(1); L.press("ArrowRight"); for (let i = 0; i < 3; i++) L.press(["ArrowUp", "ArrowDown"].find((a) => a !== L.gate().arrows[0])); assert.equal(L.end, "burnt"); assert.equal(L.press("ArrowLeft"), false);
  });
  await step("every place that rings is on the map, also on the narrow one, and can be reached with dry feet", () => {
    for (const c of CALLS) { const [x, y] = CITY.pin(c.place), way = CITY.walk(DESK.HOME, c.place); assert.ok(x > 330 && x < 1590 && y > 130 && y < 740, c.place + " " + [x, y]); assert.ok(CITY.long(way) > 60); for (let m = 0; m <= CITY.long(way); m += 5) for (const p of CITY.trail(way, m, 0)) assert.ok(p.every(Number.isFinite)); for (const [a, b] of way) assert.ok(!CITY.wet(a, b), c.place); }
    const [x, y] = GLASS.bend(960, 540); assert.deepEqual([x, y], [960, 540]);
  });
  await step("no name of the game in the interface", () => {
    const text = ["index.html", "app.js", "calls.js", "people.js", "city.js", "desk.js", "line.js", "style.css"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("docs/dispatch-sdn.html", "");
    for (const n of ["SDN", "Superhero", "AdHoc", "Phoenix", "Z-Team", "Red Ring", "Lenart", "Mecha", "Robertson", "Blazer", "Invisi", "Sonar", "Flambae", "Punch Up", "Malevola", "Golem", "Prism", "Coup[ée]", "Track Star", "Shroud", "Royd", "Phenomaman", "Waterboy", "Torrance", "DISPATCH", "AUDIO LOG", "REQUIREMENTS", "ALTER PATHS", "INTRUDER"]) assert.doesNotMatch(text, new RegExp(`\\b${n}`), n);
    assert.doesNotMatch(text, /https?:\/\/(?!www\.w3\.org)/, "no request to the network");
  });
}

async function visit() {
  const { withChrome } = await import("../tools/chrome.mjs");
  await withChrome(async ({ send, run, open, problems }) => {
    const CODE = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
    const key = async (k) => { const e = { key: k, code: CODE[k] ? k : "Key" + k.toUpperCase(), windowsVirtualKeyCode: CODE[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...e, text: k === "Enter" ? "\r" : CODE[k] ? undefined : k }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...e }); };
    const focus = () => run("[document.activeElement.id || document.activeElement.tagName, Boolean(document.activeElement.closest('main')), Boolean(document.activeElement.closest('.site-bar'))].join()"), is = async (id) => assert.equal(await focus(), `${id},true,false`);
    const where = (sel) => run(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    const mouse = async (type, [x, y], more) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, ...more }), click = async (sel) => { const p = await where(sel); await mouse("mousePressed", p); await mouse("mouseReleased", p); };
    const until = (what) => run(`(() => { for (let i = 0; i < 900; i++) { if (${what}) return true; CALLBOARD.advance(500); } return false; })()`);
    const load = async (w, h, { touch = false, reduce = false } = {}) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await open("/dispatch-sdn/"); await run("CALLBOARD.hold(), 1"); };

    await load(1000, 640);
    await step("fresh visit, no click: the first Tab and the first Enter stay inside the tribute", async () => { await is("ok"); await key("Tab"); await is("mate-hester"); await load(1000, 640); await key("Enter"); assert.equal(await run("CALLBOARD.U.phase"), "run"); await is("pin-cat"); });
    /* Every stop of Tab from here until it is back at the first one. */
    const round = async () => { const first = await focus(), seen = [first]; for (let i = 0; i < 30; i++) { await key("Tab"); const f = await focus(); if (f === first) return seen; assert.match(f, /,true,false$/, "Tab left the card: " + f); seen.push(f); } assert.fail("Tab does not come round: " + seen); };
    const behind = (l) => l.filter((f) => /^(log|fast|pin-)/.test(f)), text = (id) => run(`document.getElementById("${id}").textContent`);
    await step("behind an open card nothing takes the focus, and what does take it answers", async () => {
      await load(1000, 640); const start = await round(); assert.equal(start.length, 9); assert.deepEqual(behind(start), []); await is("ok");
      for (const p of PEOPLE) { await key("Tab"); await is("mate-" + p.id); assert.ok((await text("foot")).includes(p.talent), "Tab shows who it is"); const before = await text("said"); await key("Enter"); const now = await text("said"); assert.notEqual(now, before); assert.ok(now.includes(p.talent), "Enter says it"); assert.ok(await run("document.querySelector('#said').checkVisibility({ visibilityProperty: true })")); }
      await key("Tab"); await is("ok"); await key("Enter"); await is("pin-cat"); await key("Enter"); await is("later"); const call = await round(); assert.deepEqual(behind(call), []); assert.ok(call.some((f) => f.startsWith("mate-dot"))); assert.ok(call.some((f) => f.startsWith("go")));
      await key("Escape"); await is("pin-cat"); await key("l"); await is("ok"); assert.deepEqual(behind(await round()), []); assert.ok(!(await round()).some((f) => f.startsWith("mate"))); await key("Escape"); await is("pin-cat");
      await run("document.querySelector('#log').focus()"); await key("Enter"); assert.match(await text("sheet"), /Nothing yet/, "in the open, the night log opens"); await is("ok"); await key("Escape");
      await run("CALLBOARD.openFault()"); assert.deepEqual(behind(await round()), []); await load(1000, 640); await key("Enter");
    });
    await step("the first call by keyboard: listen, decide, choose, send, and the report", async () => {
      await key("Enter"); await is("later"); assert.equal(await run("document.querySelector('.dots').textContent"), "1/3"); await key("s"); assert.equal(await run("CALLBOARD.E.call('cat').state"), "rings", "nobody goes before a choice");
      await key("Enter"); await key("ArrowRight"); assert.match(await run("document.querySelector('#line').textContent"), /very quiet/); await key("ArrowDown"); await is("read-0"); await key("ArrowDown"); await is("read-1"); assert.equal(await run("document.querySelector('#read-1').getAttribute('aria-checked')"), "true");
      await key("8"); assert.match(await run("document.querySelector('#odds').textContent"), /100%/); assert.match(await run("document.querySelector('#hint').textContent"), /if you read it right/); await key("x"); assert.match(await run("document.querySelector('#odds').textContent"), /—/); await key("8"); await key("s"); await run("CALLBOARD.advance(1200), 1");
      assert.equal(await run("CALLBOARD.E.call('cat').state"), "walk"); assert.equal(await run("document.querySelector('#mate-dot .state').textContent"), "ON CALL"); await is("fast"); assert.ok(await until("CALLBOARD.E.call('cat').state === 'report'")); await key("c"); await is("close"); await run("for (let i = 0; i < 8; i++) CALLBOARD.advance(450)");
      assert.match(await run("document.querySelector('#flag').textContent"), /Tea: taken/); assert.match(await run("document.querySelector('#line').textContent"), /pot of tea/); assert.equal(await run("CALLBOARD.E.helped"), 1);
    });
    await step("a control that goes away hands the focus on", async () => { await key("Escape"); assert.notEqual((await focus()).split(",")[0], "BODY"); assert.ok(await until("CALLBOARD.E.waiting().length")); await key("c"); await run("CALLBOARD.read(0); CALLBOARD.choose('bram'); document.querySelector('.slot').focus()"); await key("Enter"); await is("mate-bram"); await key("Escape"); assert.match(await focus(), /^pin-/); });
    await step("a call by mouse: the pin, a reading, a card pulled into the call, SEND", async () => {
      await click(".pin[data-state=rings]"); const id = await run("CALLBOARD.U.open"), truth = CALLS.find((c) => c.id === id); assert.ok(truth); await click("#later"); await click(`#read-${truth.truth}`); const from = await where("#mate-nell .art"), to = await where("#call");
      await mouse("mousePressed", from); await mouse("mouseMoved", [from[0] + 20, from[1] - 30], { buttons: 1 }); await mouse("mouseMoved", to, { buttons: 1 }); await mouse("mouseReleased", to); assert.equal(await run("CALLBOARD.E.call(CALLBOARD.U.open).team.join()"), "nell"); await click(".slot"); assert.equal(await run("CALLBOARD.E.call(CALLBOARD.U.open).team.length"), 0); await click("#mate-yusuf"); await click("#go"); await run("CALLBOARD.advance(1200), 1"); assert.equal(await run(`CALLBOARD.E.call("${id}").state`), "walk");
    });
    await step("night log, keys, and no sound before it is asked for", async () => { await key("l"); await is("ok"); assert.match(await run("document.querySelector('#sheet').textContent"), /Cat on the Gasworks/); await key("Escape"); assert.equal(await run("document.querySelector('#sheet').hidden"), true); await key("h"); assert.equal(await run("document.querySelector('#keys').hidden"), false); await key("Escape"); assert.equal(await run("document.querySelector('#keys').hidden"), true); assert.equal(await run("document.querySelector('#sound').getAttribute('aria-pressed') + CALLBOARD.U.sound"), "falsefalse"); });
    await step("the red screen by keyboard, and back to the evening", async () => {
      await run("CALLBOARD.openFault()"); assert.match(await focus(), /^BUTTON,true/); await key("ArrowRight"); for (const w of ["d", "h"]) { for (const a of await run(`CALLBOARD.U.line.gates.${w}.arrows`)) await key(a); if (w === "d") for (const a of ["ArrowUp", "ArrowRight", "ArrowRight", "ArrowDown"]) await key(a); }
      await key("ArrowRight"); await key("ArrowRight"); assert.equal(await run("CALLBOARD.U.line.end"), "held"); await is("let"); await key("Enter"); assert.equal(await run("CALLBOARD.E.stormy"), "held"); assert.notEqual((await focus()).split(",")[0], "BODY");
    });
    await step("the evening ends, says so, and another one can begin", async () => { assert.ok(await until("(CALLBOARD.E.waiting().filter((c) => c.state === 'report').forEach((c) => { CALLBOARD.openCall(c.id); CALLBOARD.closeCall(); }), CALLBOARD.U.sheet === 'end')")); assert.match(await run("document.querySelector('#sheet').textContent"), /of 10 helped/); await is("ok"); await key("Enter"); assert.equal(await run("CALLBOARD.E.number + CALLBOARD.E.clock()"), "218:00"); assert.match(await focus(), /^pin-/); });

    await load(360, 740, { touch: true, reduce: true });
    await step("360 px by touch, with reduced motion: nothing sticks out, a call can be sent", async () => {
      const tap = async (sel) => { await run(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: "center" })`); const [x, y] = await where(sel); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }, wide = () => run("document.documentElement.scrollWidth");
      const out = () => run(`[...document.querySelectorAll("main button")].filter((e) => { const r = e.getBoundingClientRect(); return e.checkVisibility() && (r.left < 0 || r.right > 360 || r.height < 24); }).map((e) => e.id)`);
      assert.equal(await wide(), 360); await tap("#ok"); await tap("#pin-cat"); assert.equal(await run("CALLBOARD.U.open"), "cat"); assert.equal(await wide(), 360); assert.deepEqual(await out(), []); await tap("#read-1"); await tap("#mate-dot"); await tap("#go"); await run("CALLBOARD.advance(400), 1"); assert.equal(await run("CALLBOARD.E.call('cat').state"), "walk"); await run("CALLBOARD.openFault()"); assert.equal(await wide(), 360); assert.deepEqual(await out(), []);
    });
    await step("the console is clean and nothing is asked from the network", () => assert.deepEqual(problems, []));
  });
}

const late = setTimeout(() => { console.error("FAIL Chrome did not answer in 50 s"); process.exit(1); }, 50e3);
rules().then(visit).then(() => { clearTimeout(late); console.log("all passed"); }, (e) => { console.error("FAIL " + (e.stack ?? e)); process.exit(1); });
