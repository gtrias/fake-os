"use strict";
/* node uac-terminal/test.js [--rules]
   First the rules, without a browser. Then whole visits in headless Chrome, with real keys, clicks and touches. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
for (const f of ["rules.js", "art.js", "texts.js"]) require("./" + f);
const { Base, RELAY, CALIBRATION, LAMP, SYSTEMS, RACKS } = RULES;
let failed = 0;
const report = (name, e) => { console.log(`${e ? "FAIL" : "ok  "} ${name}${e ? "\n     " + (e.message ?? e) : ""}`); if (e) failed++; };
const test = (name, work) => { try { work(); report(name); } catch (e) { report(name, e); } };
const seconds = (hms) => hms.split(":").reduce((a, n) => a * 60 + +n, 0), run = (b, s) => { for (let t = 0; t < s; t += .1) b.tick(.1); };
const ready = (rack = "steady") => { const b = new Base(3); b.isolate(b.culprit); b.reset(); b.take(rack); return b; };

test("in every visit one record alone shows a leak, and it begins before the bus trips", () => {
  const seen = new Set();
  for (let s = 0; s < 400; s++) {
    const b = new Base(s), leaks = b.records.filter((r) => r.leak); assert.equal(leaks.length, 1); assert.equal(leaks[0].name, b.culprit); assert.ok(seconds(leaks[0].leakAt) < seconds("03:14:19")); seen.add(b.culprit);
    const early = b.records.filter((r) => seconds(r.stopped) < seconds("03:14:19")); assert.equal(early.length, 1); assert.equal(early[0].by, "hand");
    assert.equal(new Set(b.records.map((r) => r.stopped)).size, 5);
  }
  assert.equal(seen.size, SYSTEMS.length);
});
test("the power trips until the leaking system is cut off", () => {
  const b = new Base(8); assert.equal(b.reset(), "trip"); b.isolate(SYSTEMS.find((n) => n !== b.culprit)); assert.equal(b.reset(), "trip"); assert.equal(b.step, "wrong"); assert.equal(b.trips, 2); assert.equal(b.take("steady"), false);
  b.isolate(b.culprit); assert.equal(b.step, "reset"); assert.equal(b.reset(), "on"); assert.equal(b.step, "rack"); assert.equal(b.isolate(SYSTEMS[0]), false, "too late to change it");
});
test("cells: never more than the rack, never more than five in a load, never less than none", () => {
  const b = ready(); for (let i = 0; i < 9; i++) b.move("sluice", 1); assert.equal(b.cells.sluice, 5); for (let i = 0; i < 9; i++) b.move("pumps", 1); assert.equal(b.cells.pumps, 3); assert.equal(b.spare, 0); assert.equal(b.move("heat", 1), false); assert.equal(b.move("heat", -1), false);
  b.take("strong"); assert.equal(b.spare, 7, "a new rack gives the cells back");
});
for (const rack of Object.keys(RACKS)) test(`the ${rack} rack can open the door, but not in one go`, () => {
  const b = ready(rack), put = (heat, pumps, sluice) => { for (const k of ["heat", "pumps", "sluice"]) while (b.cells[k]) b.move(k, -1); for (const [k, n] of Object.entries({ heat, pumps, sluice })) for (let i = 0; i < n; i++) assert.ok(b.move(k, 1), k); };
  put(2, 0, 5); assert.equal(b.door(), "water"); put(0, 4, 0); run(b, 5); assert.equal(b.water, 2.4, "cold pumps are frozen"); put(2, 3, 0); run(b, 5); assert.equal(b.water, 2.4, "three cells do not lift the water");
  put(2, 4, 0); assert.equal(b.step, "wait"); run(b, rack === "steady" ? 7 : 3); assert.ok(b.water > 0); run(b, 2); assert.equal(b.water, 0); assert.equal(b.door(), "motor"); put(0, 0, 5); assert.equal(b.door(), "heat"); put(2, 0, 5); assert.equal(b.step, "door"); assert.equal(b.door(), null); assert.ok(b.open); assert.equal(b.move("heat", -1), false);
});
test("cold never ends the visit, and the heating brings the warmth back", () => { const b = new Base(1); run(b, 600); assert.equal(b.warmth, 5); b.isolate(b.culprit); b.reset(); b.take("steady"); b.move("heat", 2); run(b, 20); assert.equal(b.warmth, 100); });
test("the report keeps the times of the frames", () => {
  assert.equal(RELAY.gaps - RELAY.scan, 1.25); assert.deepEqual(RELAY.rows, [4.25, 5.25, 6.25, 7]); assert.deepEqual(RELAY.posts.slice(1).map((t, i) => t - RELAY.posts[i]), [1.25, 1.25]); assert.equal(RELAY.call, 31); assert.ok(Math.abs(RELAY.end - 42) <= 2); assert.equal(LAMP.every, 2); assert.equal(CALIBRATION.red, 3);
  const flat = Object.values(RELAY).map((v) => [v].flat()[0]); assert.deepEqual(flat, [...flat].sort((a, b) => a - b));
});
test("no name of the game in the station, and a name of its own", () => {
  const all = ["index.html", "app.js", "art.js", "rules.js", "texts.js", "style.css"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replace("../docs/uac-terminal.html", "").toLowerCase();
  for (const w of ["doom", "uac", "union aerospace", "ua-corp", "praetor", "argent", "hayden", "vega", "pierce", "lazarus", "slayer", "demon", "mixom", "hell", "codex", "arsenal", "echo record", "security system"]) assert.ok(!new RegExp(`\\b${w}`).test(all), w);
  assert.ok(!/https?:|fetch\(|import\(/.test(all), "nothing is asked from the network");
  const names = fs.readFileSync(path.join(__dirname, "../systems.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)); assert.ok(names.every((s) => s.slug === "uac-terminal" || s.homage !== "RESCLOSA"));
});

async function visits() {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), WAIT = 15;
  /* A call that Chrome does not answer is a failed check with the name of the call, and every check after it fails at once. */
  let dead = null;
  const answered = async (what, call) => {
    if (dead) throw dead; let timer; const late = new Promise((_, no) => { timer = setTimeout(() => no(dead = new Error(`Chrome gave no answer in ${WAIT} s to ${what}`)), WAIT * 1000); });
    try { return await Promise.race([call(), late]); } finally { clearTimeout(timer); }
  };
  const start = setTimeout(() => { throw new Error("FAIL Chrome started, but gave no answer to its first calls (/json, WebSocket, Page.enable, Runtime.enable, Log.enable, Network.enable)"); }, 30000);
  await withChrome(async (chrome) => {
    clearTimeout(start); const { origin, problems } = chrome;
    const send = (method, params) => answered(`${method} ${JSON.stringify(params)}`, () => chrome.send(method, params)), run = (code) => answered("Runtime.evaluate " + code.slice(0, 160), () => chrome.run(code));
    /* The page waits for its next frame and does not get it: only pass() moves the clock. And no check looks at a picture, so Chrome paints none:
       it skips a root that lets everything through. Clicks, touches, focus and checkVisibility() do not see that; the one check that asks for opacity calls paint(). */
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "requestAnimationFrame = (f) => { window.nextFrame = f; return 1; }; { const s = new CSSStyleSheet(); s.replaceSync(':root { opacity: 0; }'); document.adoptedStyleSheets = [s]; window.paint = () => { document.adoptedStyleSheets = []; }; }" });
    /* The page before is still there for a moment, and complete: it is marked, and the new one has no mark. A question between the two may get no answer, so it is asked again. */
    const open = async (path) => {
      await run("window.before = true"); await send("Page.navigate", { url: origin + path }); let seen; const end = Date.now() + WAIT * 1000;
      while (Date.now() < end) { seen = await Promise.race([chrome.run("window.before ? 'the page before' : window.RESCLOSA ? document.readyState : 'no RESCLOSA'"), sleep(1000).then(() => "no answer")]).catch((e) => e.message.split("\n")[0]); if (seen === "complete") return; await sleep(20); }
      throw new Error(`${path} did not load in ${WAIT} s, last seen: ${seen}`);
    };
    const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
    const key = async (k, modifiers = 0) => { const p = { key: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0), modifiers, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }; await Promise.all([send("Input.dispatchKeyEvent", { type: "keyDown", ...p }), send("Input.dispatchKeyEvent", { type: "keyUp", ...p, text: undefined })]); };
    /* load: false is the start of a visit in the page that is already there. begin() makes everything new, as "Start again" does; only what is said of a fresh page needs a load. */
    const page = async (width, { reduce = false, load = true } = {}) => { const touch = width < 600; await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await send("Emulation.setDeviceMetricsOverride", { width, height: touch ? 740 : 900, deviceScaleFactor: 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); if (!load) return run("RESCLOSA.begin()"); await open("/uac-terminal/"); await run("document.fonts.ready.then(() => 1)"); };
    const active = () => run(`(() => { const e = document.activeElement; return { main: document.querySelector("main").contains(e), bar: !!e.closest(".site-bar"), what: e.dataset.do ?? e.id, text: e.textContent.trim() }; })()`);
    const pass = (s) => run(`for (let t = 0; t < ${s}; t += .05) RESCLOSA.step(.05)`), state = (x) => run(`(() => { const B = RESCLOSA.base, U = RESCLOSA.ui; return ${x}; })()`);
    const lamp = (n, dt) => run(`Array.from({ length: ${n} }, () => { RESCLOSA.step(${dt}); return document.querySelector("#stage").classList.contains("lamp"); })`);   /* is the red lamp on, after each step */
    const check = async (name, work) => { try { await work(); report(name); } catch (e) { report(name, e); } };
    const press = (touch) => async (what) => {   /* a real click or touch, on something that is really there */
      const p = await run(`(() => { const all = [...document.querySelectorAll(${JSON.stringify(what.startsWith("#") ? what : `[data-do="${what}"]`)})].filter((e) => e.checkVisibility() && !e.disabled); const e = ${touch} ? all.at(-1) : all[0]; if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, hit = document.elementFromPoint(x, y); return { x, y, w: r.width, h: r.height, hit: e === hit || e.contains(hit) }; })()`);
      assert.ok(p, `${what} is not there`); assert.ok(p.hit, `${what} is covered`); if (touch) assert.ok(p.h >= 40 && p.w >= 40, `${what} is ${p.w} x ${p.h}`);
      if (touch) {   /* the click comes a little after the finger has left */
        await run("window.clicked = new Promise((yes) => addEventListener('click', () => yes(true), { once: true, capture: true })); 1");
        await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); assert.ok(await run(`Promise.race([clicked, new Promise((no) => setTimeout(no, 5000, false))])`), `the touch on ${what} made no click`);
      } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x: p.x, y: p.y });
    };
    const visit = async (go, menus, leave) => {   /* the whole way, with one kind of hand */
      await go("report"); for (let i = 0; i < 20 && await state("U.scene") !== "room"; i++) await go("#skip"); assert.equal(await state("U.scene"), "room");
      await go("go:door"); assert.equal(await state("U.notice.text"), "No power");
      await go("go:power"); await go("reset"); assert.equal(await state("B.trips"), 1); await pass(3); await leave();
      await go("go:terminal"); for (let i = 0; i < 5; i++) { await go("record:" + i); await go("play"); await pass(5.2); assert.equal(await state("B.heard.size"), i + 1); }
      assert.match(await run(`document.querySelector("[data-id=holo]").innerText`), /Stopped \d\d:\d\d:\d\d/); await go("record:" + await state("B.records.findIndex((r) => r.leak)")); await go("isolate"); assert.equal(await state("B.isolated === B.culprit"), true); await leave();
      await go("go:power"); await go("reset"); assert.equal(await state("B.power"), true); await pass(3); await leave();
      await go("go:drone"); await go("rack:steady"); await go("take"); assert.equal(await state("U.scene"), "menus");
      for (const c of ["pumps", "pumps", "pumps", "pumps", "heat", "heat"]) await go(`cell:${c}:1`); await pass(9); assert.equal(await state("B.water"), 0);
      for (let i = 0; i < 4; i++) await go("cell:pumps:-1"); for (let i = 0; i < 5; i++) await go("cell:sluice:1"); await leave(); assert.equal(await state("U.scene"), "room");
      await go("go:door"); assert.equal(await state("B.open"), true); await pass(5); assert.equal(await state("U.scene"), "end"); assert.match(await run(`document.querySelector("#stage").innerText`), /START AGAIN/);
      await go("again"); assert.equal(await state("U.scene === 'relay' && !B.open"), true);
    };

    await page(1440);
    await check("a fresh page: the focus is on the main button, with no click before", async () => { const a = await active(); assert.equal(a.what, "report"); assert.ok(a.main && !a.bar); });
    await check("the clock of the page runs by itself, frame after frame", async () => { assert.ok(await run("(() => { const t = RESCLOSA.ui.now; for (const ms of [0, 40, 80]) { const f = nextFrame; nextFrame = null; f(ms); } return RESCLOSA.ui.now > t && !!nextFrame; })()")); });
    await check("the first Tab goes to another control of the tribute, not to the bar", async () => { await key("Tab"); const a = await active(); assert.ok(a.main && !a.bar, JSON.stringify(a)); assert.equal(a.what, "earlier"); });
    await check("the first Enter starts the report", async () => { await page(1440); await key("Enter"); assert.ok(await state("U.t") !== null); assert.equal(await run("location.pathname"), "/uac-terminal/"); assert.equal((await active()).what, "skip"); });
    await check("with the focus lost, Tab and Enter still act in the tribute", async () => { await page(1440, { load: false }); await run("document.activeElement.blur()"); await key("Tab"); assert.equal((await active()).what, "report"); await run("document.activeElement.blur()"); await key("Enter"); assert.ok(await state("U.t") !== null); });
    await check("the bar can still be reached with Shift+Tab", async () => { await page(1440, { load: false }); await key("Tab", 8); assert.ok((await active()).bar); });
    await check("the report runs by itself: survey, gaps, map, dead post, call, visor, corridor", async () => {
      await page(1440, { load: false }); await run("RESCLOSA.freeze()"); await key("Enter"); const text = () => run(`[...document.querySelectorAll(".layer.on")].map((l) => l.innerText).join(" ")`), saw = [];
      for (const [t, want] of [[1.5, /STARTING SURVEY/], [2.5, /SURVEY HAS GAPS/], [7.9, /FIRST FAULT:\s+NO READING/], [9.5, /NORTH UPLINK FEED:\s+SILENT\s+NO CARRIER/], [16, /Post 3 - SILENT/], [19.6, /CLOSING IN\s+DEAD FEEDER LOCATED/], [28, /FEEDER\s+FAULT/], [32, /VOICE LINE OPEN[\s\S]+thirty-one/]]) { await pass(t - await state("U.t")); saw.push([want, await text()]); }
      for (const [want, got] of saw) assert.match(got, want); await pass(42 - await state("U.t")); assert.equal(await state("U.scene"), "calibrate"); await pass(7.2); assert.equal(await state("U.scene"), "room"); assert.equal((await active()).what, "go:terminal");
    });
    await check("a whole visit with keys only", async () => {
      await page(1440, { load: false }); await run("RESCLOSA.freeze()");
      const go = async (what) => { const is = async () => (await active()).what === what.replace("#", ""); for (let i = 0; i < 60 && !await is(); i++) await key(i < 30 ? "ArrowRight" : "Tab"); assert.ok(await is(), `cannot reach ${what} by keyboard`); await key("Enter"); };
      await visit(go, null, () => key("Escape"));
    });
    await check("a whole visit with the mouse", async () => { await page(1440, { load: false }); const go = press(false); await visit(go, null, () => go("#back")); });
    await check("a whole visit by touch, 360 px wide", async () => { await page(360); await run("RESCLOSA.freeze()"); const go = press(true); await visit(go, null, () => go("#back")); });
    await check("360 px: no screen is wider than the window, and its texts are 11 px or more", async () => {
      await run("paint()");
      for (const scene of ["relay", "end", "calibrate", "room", "terminal", "power", "feed", "drone", "menus:map", "menus:kit", "menus:cells", "menus:log"]) { const [s, tab] = scene.split(":"); await run(`RESCLOSA.begin(4); ${tab ? `RESCLOSA.ui.tab = "${tab}";` : ""} RESCLOSA.show("${s}")`);
        assert.ok(await run("document.documentElement.scrollWidth <= innerWidth"), scene + " is too wide"); const small = await run(`[...document.querySelectorAll("main *")].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest(".sr-only, .view") && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11 && !e.matches(".tiny")).map((e) => e.textContent)`); assert.deepEqual(small, [], scene); }
    });
    await check("menus: M opens them, Esc goes back to the screen before, every tab works", async () => { await page(1440, { load: false }); await run(`RESCLOSA.freeze(); RESCLOSA.show("power")`); await key("m"); for (const t of ["map", "kit", "cells", "log"]) { await run(`{ const b = document.querySelector('[data-do="tab:${t}"]'); b.focus(); b.click(); }`); assert.equal(await run(`document.querySelector('[role=tab][aria-selected=true]').dataset.do`), "tab:" + t); assert.equal((await active()).what, "tab:" + t); } await key("Escape"); assert.equal(await state("U.scene"), "power"); });
    await check("less motion: no transition, no red lamp, the sight jumps", async () => { await page(1440, { reduce: true }); await run("RESCLOSA.freeze()"); await key("Enter"); await pass(14.6); assert.equal(await run(`document.querySelector("[data-id=sx]").getAttribute("transform")`), "translate(180 0)"); assert.equal(await run(`getComputedStyle(document.querySelector(".layer")).transitionDuration`), "0s"); assert.ok(!(await lamp(20, .1)).includes(true)); });
    await check("the red lamp comes every two seconds, and can be put out", async () => { await page(1440, { load: false }); await run("RESCLOSA.freeze()"); const n = (await lamp(100, .05)).filter((on, i, all) => on && !all[i - 1]).length; assert.ok(n === 2 || n === 3, String(n)); await run(`document.querySelector('[data-do=lamp]').click()`); assert.match(await run(`document.querySelector('[data-do=lamp]').innerText`), /LAMP ON/); assert.ok(!(await lamp(45, .05)).includes(true)); });
    await check("sound is off until it is asked for", async () => { assert.equal(await run(`document.querySelector("#sound").getAttribute("aria-pressed")`), "false"); await key("n"); assert.equal(await run(`document.querySelector("#sound").getAttribute("aria-pressed")`), "true"); });
    await check("no errors in the console, no request outside", async () => assert.deepEqual(problems, []));
  });
}
(async () => { if (!process.argv.includes("--rules")) await visits(); console.log(failed ? `${failed} failed` : "all passed"); process.exitCode = failed ? 1 : 0; })();
