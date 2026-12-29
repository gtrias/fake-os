"use strict";
/* The evenings without a browser first. Then one headless Chrome, with the clock of the page moved by hand: a first visit by
   keyboard, open cards, the mouse, 360 px by touch with reduced motion. Run: node black-mirror-granular/test.js */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { NIGHT } = require("./night.js");
const step = async (name, f) => { await f(); console.log("ok   " + name); };
const known = (n) => { const E = NIGHT.evening(n); E.dusk(1); E.choose(E.C.group); return E; };

async function rules() {
  await step("groups come home one after the other, one never does, and nobody is named too early", () => {
    for (let n = 1; n <= 6; n++) {
      const E = NIGHT.evening(n), g = E.C.group; assert.equal(E.count(), 0); assert.equal(E.choose(g), false); assert.match(E.said, /Too early/); let last = 0;
      while (E.fill < 1) { E.dusk(.07); assert.ok(E.count() >= last); last = E.count(); } assert.equal(E.count(), 175); assert.equal(E.time(), "20:40"); assert.equal(E.dusk(.1), false);
      for (let k = 0; k < 8; k++) if (k !== g) { assert.equal(E.home(k), 1); assert.equal(E.choose(k), false); } assert.equal(E.home(g), 0); assert.equal(E.stage, "group"); assert.ok(E.choose(g)); assert.equal(E.stage, "place");
    }
  });
  await step("every evening has one place and one reason, and the bee, the map or the log shows it", () => {
    assert.equal(new Set(NIGHT.CASES.map((c) => c.why)).size, 6); assert.equal(new Set(NIGHT.CASES.map((c) => c.group)).size, 6);
    for (let n = 1; n <= 6; n++) {
      const E = known(n), odd = NIGHT.PARTS.filter((p) => E.look(p.id).odd); assert.ok(odd.length >= 1 && odd.length <= 2, E.C.why); assert.ok(E.C.log.length === 3);
      for (const p of NIGHT.PLACES) if (p.id !== E.C.at) { assert.equal(E.go(p.id), false); assert.ok(!E.said.includes("{"), E.said); assert.equal(E.because(E.C.why), false, "not before they are found"); } assert.ok(E.go(E.C.at));
      for (const r of NIGHT.REASONS) if (r.id !== E.C.why) assert.equal(E.because(r.id), false); assert.equal(E.tries, 5); assert.equal(E.ruled.length, 5); assert.ok(E.because(E.C.why)); assert.equal(E.stage, "home"); assert.equal(E.count(), 200); assert.ok(E.said.includes(E.time()) && !E.said.includes("{"));
    }
  });
  await step("the dance and the map agree, and an hour on the clock is 15 degrees", () => {
    const all = NIGHT.PLACES.map((p) => NIGHT.dance(p.id)); for (let i = 0; i < 8; i++) for (let k = 0; k < i; k++) assert.ok(Math.abs(all[i].angle - all[k].angle) > 5 || Math.abs(all[i].run - all[k].run) > .3, "two places with one dance");
    for (const p of NIGHT.PLACES) { const d = NIGHT.dance(p.id), a = (d.angle + NIGHT.SUN) * Math.PI / 180; assert.ok(Math.hypot(Math.sin(a) * d.run * 100 - p.x, Math.cos(a) * d.run * 100 - p.y) < 8, p.name); }
    const [a, b] = [NIGHT.dance("meadow"), NIGHT.dance("hollow")]; assert.ok(Math.abs(b.angle - a.angle - 15) <= 1, `${b.angle - a.angle}`); assert.equal(a.run, b.run);
  });
  await step("no name of the work in the interface", () => {
    const text = ["index.html", "app.js", "night.js", "bee.js", "hum.js", "valley.js", "style.css"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("docs/black-mirror-granular.html", "");
    for (const w of [/black mirror/i, /granular/i, /\bgrains\b/i, /consular/i, /tawny/i, /\bgeorge/i, /\bADI\b/, /\bRT_DT/, /netflix/i, /hated/i, /deactivate/i]) assert.doesNotMatch(text, w);
  });
}

async function visit() {
  const { withChrome } = await import("../tools/chrome.mjs");
  await withChrome(async ({ send, run, open, problems }) => {
    const CODE = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, F1: 112, F2: 113, F3: 114 };
    const key = async (k, modifiers = 0) => { const e = { key: k, code: k, modifiers, windowsVirtualKeyCode: CODE[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...e, text: k === "Enter" ? "\r" : CODE[k] ? undefined : k }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...e }); };
    const focus = () => run("[document.activeElement.id || document.activeElement.tagName, Boolean(document.activeElement.closest('main, #veil')), Boolean(document.activeElement.closest('.site-bar'))].join()"), is = async (id) => assert.equal(await focus(), `${id},true,false`);
    const J = (x) => run(`JSON.stringify(${x})`).then((t) => t && JSON.parse(t)), text = (id) => run(`document.getElementById("${id}").textContent`);
    const where = (sel) => J(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    const mouse = (type, [x, y], more) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, ...more }), click = async (at) => { const p = typeof at === "string" ? await where(at) : at; await mouse("mousePressed", p); await mouse("mouseReleased", p); };
    const load = async (w, h, { touch = false, reduce = false } = {}) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await open("/black-mirror-granular/"); await run("SKEP.hold(), 1"); };
    const round = async () => { const first = await focus(), seen = [first]; for (let i = 0; i < 12; i++) { await key("Tab"); const f = await focus(); if (f === first) return seen; assert.match(f, /,true,false$/, "Tab left the card: " + f); seen.push(f); } assert.fail("Tab does not come round: " + seen); };

    await load(900, 600);
    await step("fresh visit, no click: the first Tab and the first Enter stay inside the tribute, and nothing behind the card takes the focus", async () => {
      await is("ok"); await key("Tab"); await is("to-keys"); await key("Tab"); await is("ok"); assert.deepEqual(await round(), ["ok,true,false", "to-keys,true,false"]); assert.equal(await run("document.querySelector('#screen').inert && document.querySelector('#guide').inert"), true);
      await key("Tab"); await key("Enter"); assert.equal(await run("SKEP.U.card"), "keys"); await is("ok"); assert.equal((await round()).length, 1); await key("Escape"); await is("ok"); assert.equal(await run("SKEP.U.card"), "start"); await key("Enter"); assert.equal(await run("SKEP.U.card"), null); await is("next");
      await key("Tab"); assert.match(await focus(), /,true,false$/); await run("document.querySelector('#next').focus()");
    });
    await step("the evening by keyboard: listen, name the group, read a bee, find the place", async () => {
      await run("SKEP.advance(1500), 1"); const early = await run("SKEP.E.count()"); assert.ok(early > 0 && early < 175, String(early)); await key("Enter"); assert.equal(await run("SKEP.E.count()"), 175); assert.match(await text("next"), /Group 0/); await key("Enter"); assert.match(await text("say"), /Group 0 is home/);
      await key("ArrowLeft"); assert.equal(await run("SKEP.U.pick"), 7); await key("ArrowDown"); assert.equal(await run("document.querySelector('#lines [aria-selected=true]').id"), "line-1"); await key("5"); assert.match(await text("heard"), /Group 5, 164 Hz/); await key("Enter"); assert.equal(await run("SKEP.E.stage"), "place"); await is("next");
      await key("Enter"); assert.equal(await run("SKEP.U.view"), "bee"); await is("next"); assert.match(await text("say"), /44° right of the sun, 2.9 s/); for (let i = 0; i < 5; i++) await key("ArrowRight"); assert.match(await text("say"), /Baskets: 0.00 g/); assert.match(await run("document.querySelector('#steps').children[1].className"), /done/);
      await run("SKEP.advance(1500), 1"); assert.deepEqual(await J("SKEP.U.spin"), await J("SKEP.U.goal")); await key("Enter"); assert.equal(await run("SKEP.U.view"), "valley"); await key("Enter"); assert.match(await text("say"), /Nobody from group 5 at Mill Meadow/);
      for (let i = 0; i < 8 && await text("spot") !== "High Orchard"; i++) await key("ArrowRight"); assert.equal(await run("[...document.querySelectorAll('#match .fit')].length"), 2); await key("Enter"); assert.equal(await run("SKEP.E.stage"), "why"); await is("next");
    });
    await step("the question: a wrong reason goes away and hands the focus on, the right one brings them home", async () => {
      await key("Enter"); await is("why-buds"); assert.equal((await round()).length, 7); await key("Escape"); await is("next"); await key("w"); await key("2"); await is("why-lamp"); await key("Enter"); assert.match(await run("document.querySelector('.told').textContent"), /none that is bright enough.*BLOOM/); await is("why-buds"); assert.equal(await run("document.querySelector('#why-lamp').disabled"), true);
      await key("Enter"); assert.equal(await run("SKEP.E.stage"), "home"); await is("next"); await run("SKEP.advance(3000), 1"); assert.ok(await run("SKEP.U.flight > .4 && SKEP.U.flight < 1")); await run("SKEP.advance(4000), 1"); assert.equal(await run("SKEP.U.card"), "end"); await is("ok"); assert.match(await text("card"), /All 200 are home.*second try/); await key("Enter"); assert.equal(await run("SKEP.E.number + SKEP.U.card"), "2start");
    });
    await step("by mouse: a group, a part, a tool, a turn of the bee, a place, a layer", async () => {
      await click("#ok"); await click("#next"); await click("#group-2"); assert.equal(await run("SKEP.U.pick"), 2); await click("#next"); await click("#tab-bee"); await click("#part-eyes"); assert.match(await text("say"), /900 lux/);
      await click("#tools button[title='Legs']"); assert.deepEqual(await J("SKEP.U.show.off"), ["legs"]); await click("#tools button[title='As it was']"); assert.deepEqual(await J("SKEP.U.show.off"), []); const [x, y] = await where("#wire"); await mouse("mousePressed", [x - 20, y + 10]); await mouse("mouseMoved", [x + 40, y + 10], { buttons: 1 }); await mouse("mouseReleased", [x + 40, y + 10]); assert.ok(await run("SKEP.U.goal.yaw > .3"));
      await click("#tab-valley"); await click("#layer-light"); assert.equal(await run("document.querySelector('#layer-light').getAttribute('aria-pressed')"), "true"); await click("#layer-signal"); assert.equal(await run("SKEP.U.picture"), "signal");
      const at = await J(`(() => { const r = document.querySelector("#map").getBoundingClientRect(), [a, b] = VALLEY.lens(r.width, r.height, { above: true }).to(190, 215); return [r.x + a, r.y + b]; })()`); await click(at); assert.equal(await text("spot"), "Tomato House"); await click("#look"); assert.equal(await run("SKEP.E.stage"), "why");
    });
    await step("a control that goes away hands the focus on; no sound before it is asked for", async () => { await key("F1"); await run("document.querySelector('#group-2').focus()"); await key("F2"); await is("next"); await run("document.querySelector('#tools button').focus()"); await key("ArrowDown"); assert.equal(await run("document.activeElement.title"), "Sun clock"); await key("F3"); await is("next"); assert.equal(await run("document.querySelector('#sound').getAttribute('aria-pressed') + SKEP.U.sound"), "falsefalse"); });

    await load(360, 740, { touch: true, reduce: true });
    await step("360 px by touch, with reduced motion: nothing sticks out, nothing moves, the evening can be finished", async () => {
      const tap = async (sel) => { await run(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: "center" })`); const [x, y] = await where(sel); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
      const fits = async () => { assert.equal(await run("document.documentElement.scrollWidth"), 360); assert.deepEqual(await J(`[...document.querySelectorAll("main button, #veil button")].filter((e) => { const r = e.getBoundingClientRect(); return e.checkVisibility() && (r.left < -1 || r.right > 361 || r.height < 24); }).map((e) => e.id || e.title)`), []); };
      await fits(); await tap("#ok"); assert.equal(await run("SKEP.E.count()"), 175); await tap("#group-5"); await fits(); await tap("#next"); await tap("#next"); await fits(); await tap("#part-baskets"); assert.equal(await run("SKEP.E.part"), "baskets"); await tap("#next"); await fits(); for (let i = 0; i < 8 && await text("spot") !== "High Orchard"; i++) await tap("#after"); await tap("#next"); await tap("#next"); await fits(); await tap("#why-buds"); assert.equal(await run("SKEP.U.card"), "end"); assert.equal(await run("SKEP.U.t"), 0);
    });
    await step("the console is clean and nothing is asked from the network", () => assert.deepEqual(problems, []));
  });
}

const late = setTimeout(() => { console.error("FAIL Chrome did not answer in 50 s"); process.exit(1); }, 50e3);
rules().then(visit).then(() => { clearTimeout(late); console.log("all passed"); }, (e) => { console.error("FAIL " + (e.stack ?? e)); process.exit(1); });
