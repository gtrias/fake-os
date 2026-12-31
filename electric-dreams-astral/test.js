"use strict";
/* node electric-dreams-astral/test.js
   First the rules of the tour, without a browser; then the page in one headless Chrome, with real keys and a real pointer.
   The page's clock is moved on by the test. Needs Chrome. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { Tour, FINDS, SAY, TRUTHS, HELLO, NAMES, LAST_LIGHT, STARS, TURN, FAR, ARRIVE } = require("./story.js");
const { CURVES } = require("./shapes.js");
let count = 0; const done = (name) => { count++; console.log("ok   " + name); }, test = (name, f) => { f(); done(name); };
const met = (...found) => { const t = new Tour(); t.call(); for (const f of found) t.find(f); return t; };

test("only what was noticed can be told; the question and the kind lie are always there", () => {
  const t = new Tour(); assert.equal(t.call(), HELLO); assert.deepEqual(t.options, ["how", "bright"]); assert.throws(() => t.say("lamps"));
  t.find("lamps"); assert.deepEqual(t.options, ["how", "lamps", "bright"]); assert.equal(t.find("lamps"), false); t.say("lamps"); assert.deepEqual(t.options, ["how", "bright"]);
});
test("Osgood remembers what he was told: a lie before a truth, and a truth before a lie", () => {
  const a = met("out"); a.say("bright"); assert.match(a.say("out"), /^So not as bright, then\. You meant it well\./);
  const b = met("out", "far"); assert.doesNotMatch(b.say("out"), /So not/); assert.match(b.say("bright"), /told me already/); assert.doesNotMatch(b.say("far"), /So not/);
});
test("three ends, all kind: the kept view, the plain truth, and the star with a name", () => {
  const a = met(); a.say("bright"); assert.equal(a.close().id, "kept"); assert.match(a.ended.text[1], /what the panel told you/);
  const b = met("far", "star"); b.say("far"); assert.equal(b.close().id, "plain"); assert.match(b.ended.text[1], /not mentioned/); assert.match((() => { const t = met("far"); t.say("far"); return t.close().text[1]; })(), /neither of you/);
  const c = met("star"); c.say("star"); assert.equal(c.bye, "Open the door"); c.name = NAMES[0]; assert.equal(c.close().id, "star"); assert.deepEqual(c.options, []); assert.match(c.call(), /Second Post/);
  assert.ok(!met().answered); const d = met(); d.say("how"); assert.ok(!d.answered, "a question is not an answer"); assert.equal(d.bye, "I will look. Call you back.");
});
test("the numbers agree: the ship turns at 21.3 of 412 parsecs, and the last star goes out in 2611", () => {
  assert.equal(Tour.away(0), 0); assert.equal(Tour.away(.5), TURN); assert.equal(Tour.away(1), 0); assert.ok(TURN < FAR); assert.equal(Tour.lit(2590), STARS); assert.ok(Tour.lit(2600) > 0); assert.equal(Tour.lit(LAST_LIGHT - 1) > 0, true); assert.equal(Tour.lit(LAST_LIGHT), 0);
  const t = new Tour(); assert.equal(t.left, 720); assert.equal(t.distance.toFixed(1), "20.9"); t.t = ARRIVE + 900; assert.equal(t.left, 0); assert.equal(t.distance, TURN); assert.equal(CURVES.atlas.points.split(" ").length, STARS);
});
test("the assistance always has a next step, for every order of noticing", () => {
  for (let m = 0; m < 16; m++) { const t = met(...TRUTHS.filter((_, i) => m >> i & 1)); assert.ok(t.hint.length > 20 && t.hint.length < 80); } assert.match(new Tour().hint, /MAKE CALL/); assert.match(met(...TRUTHS).hint, /hear from you/);
});
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), src = ["index.html", "style.css", "story.js", "shapes.js", "app.js"].map(read).join("\n").replace(/docs\/electric-dreams-astral\.\w+/g, "").replace(/base64,[^)]+/g, "");
test("nothing of the episode in the interface, no request to another place, sound off", () => {
  assert.doesNotMatch(src, /astral|electric dreams|philip|\bdick\b|impossible planet|primo|\brb29\b|amazon|channel 4|\bsony\b|left bank|territory|aurora|hermagon|riga|emphor|\baa\d\d\b|\bak99|kn\d\d|orbitel|itenery|constellatia|\birma\b|norton|andrews/i);
  assert.doesNotMatch(src, /https?:\/\/|fetch\(|XMLHttp|import\(|@import|refs\/|compare\/compare/); assert.match(read("index.html"), /id="sound" aria-pressed="false"/); assert.match(read("index.html"), /<title>[^<]+ · fiction-os<\/title>/);
});

/* ---------- the page ---------- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs");
  const giveUp = setTimeout(() => { console.error("FAIL Chrome did not answer in 55 s"); process.exitCode = 1; process.emit("SIGTERM", "SIGTERM"); }, 55000); giveUp.unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const CODES = { Enter: 13, Tab: 9, Escape: 27, ArrowDown: 40, ArrowLeft: 37, End: 35 };
    const key = async (k, modifiers = 0) => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, modifiers, windowsVirtualKeyCode: CODES[k], text: k === "Enter" && type === "keyDown" ? "\r" : undefined }); };
    const until = async (e) => { for (let i = 0; i < 500; i++) { if (await run(e)) return; await new Promise((r) => setTimeout(r, 15)); } throw new Error("never: " + e); };
    const focus = () => run("(() => { const e = document.activeElement, d = e.dataset; return e.id || d.do || d.say || d.name || d.go || (d.eye && 'eye' + d.eye) || e.tagName; })()"), at = async (id) => assert.equal(await focus(), id);
    const to = async (id, back) => { for (let i = 0; i < 40 && await focus() !== id; i++) { await key("Tab", back ? 8 : 0); assert.ok(await run("document.getElementById('panel').contains(document.activeElement)"), "Tab left the panel before " + id); } await at(id); };
    const text = (id) => run(`document.getElementById("${id}").textContent`), go = (s) => run(`WANDERLARK.advance(${s})`), screen = async (name) => assert.equal(await run("WANDERLARK.screen"), name), found = () => run("[...WANDERLARK.tour.found].join()");
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 900 });
    await size(1280, 720); await open("/electric-dreams-astral/");

    await at("panel"); await key("Tab"); await at("menu"); assert.ok(await run("document.querySelector('main').contains(document.activeElement)"));
    await run("document.getElementById('again').click()"); await at("panel"); let wait = 1e9; // the best of three: other work on the machine is not the page's
    for (let i = 0; i < 3 && wait >= 300; i++) { if (i) await run("document.getElementById('again').click()"); const t = performance.now(); await key("Enter"); await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))"); wait = Math.min(wait, performance.now() - t); }
    await screen("menu"); await at("k-call"); assert.ok(wait < 500, `Enter had its picture after ${wait | 0} ms`); assert.match(await text("notice"), /C15/); done(`a fresh visit: Tab and Enter act inside the panel, never on the bar (${wait | 0} ms)`);

    await run("WANDERLARK.hold()"); await key("Enter"); await screen("call"); await at("box"); await key("Enter"); assert.equal(await text("box"), "Logging in..."); await go(2); assert.match(await text("talk"), /no window/); await at("how"); await key("Enter"); assert.match(await text("talk"), /every lamp on the boat/); await at("bright");
    await key("Escape"); await screen("menu"); await at("k-call"); assert.match(await text("note"), /as bright as it was/); done("the first call sets the question, and asking him gives a hint; Escape goes back to the button it came from");

    await key("ArrowDown"); await key("ArrowLeft"); await at("k-planet"); await key("Enter"); await screen("window"); await at("eye0"); await key("Enter"); assert.match(await text("cap"), /Postcard/); assert.equal(await found(), "");
    await to("bulb"); await key("Enter"); await at("bulb"); assert.equal(await found(), "lamps"); assert.match(await text("told"), /Noted: The colours go out/); await until("getComputedStyle(document.getElementById('lit')).opacity === '0'"); assert.equal(await text("v-power"), "0.0 KW");
    const px = await run("(() => { const g = document.getElementById('true').getContext('2d'), p = g.getImageData(160, 296, 1, 1).data; return p[0] + p[1] + p[2]; })()"); assert.ok(px > 600, "the star is where ring 3 is: " + px);
    await to("eye2", true); await key("Enter"); assert.equal(await found(), "lamps,star"); assert.match(await text("cap"), /First light 2650/); done("the lights take the colours away, and what is left can be looked at");

    await to("dial"); await key("Enter"); await key("Enter"); await go(2); await to("star"); await key("Enter"); assert.match(await text("talk"), /nobody my age/); await at("box"); assert.equal(await text("box"), "Open the door"); await key("Enter");
    await screen("window"); await at("Second Post"); await key("Enter"); await at("stay"); assert.equal(await text("v-cabin"), "C14"); await key("Enter"); await screen("end"); await at("end-title"); assert.equal(await text("v-dest"), "Second Post"); assert.match(await text("content"), /shared the sandwich/); done("with keys alone, the visit ends with a named star, on the panel too");

    await run("WANDERLARK.go('menu')"); await run("document.getElementById('k-route').click()"); await screen("route"); await until("document.getElementById('content').getAnimations().length === 0"); const p = await run("(() => { const r = document.querySelector('#ship .body').getBoundingClientRect(), w = document.getElementById('way'), q = w.getPointAtLength(w.getTotalLength() * .7).matrixTransform(w.getScreenCTM()); return [r.x + r.width / 2, r.y + r.height / 2, q.x, q.y]; })()");
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: p[0], y: p[1], button: "left", clickCount: 1 }); for (const k of [.4, .7, 1]) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p[0] + (p[2] - p[0]) * k, y: p[1] + (p[3] - p[1]) * k, button: "left", buttons: 1 }); await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: p[2], y: p[3], button: "left" });
    assert.ok(Math.abs(await run("WANDERLARK.ship") - .7) < .02); assert.match(await found(), /far/); assert.match(await text("info"), /on the way back/); assert.equal(await text("v-dist"), "12.8 PC");
    await run("document.querySelector('[data-do=fly]').click()"); await go(12); assert.equal(await run("WANDERLARK.ship"), 1); assert.equal(await run("document.querySelector('[data-do=fly]').textContent"), "Fly the route"); done("the ship can be pulled along its route, or flown: it turns round long before the Veil");
    await run("WANDERLARK.go('atlas'); document.getElementById('year').focus()"); await key("End"); assert.equal(await run("WANDERLARK.year"), 2652); assert.equal(await run("[...document.querySelectorAll('.points circle')].filter((c) => c.style.display !== 'none').length"), 0); assert.match(await text("young"), /Second Post/); assert.equal((await found()).split(",").length, 4); done("the years put the Veil out, star by star");

    await go(40); await until("document.getAnimations().every((a) => a.playState !== 'running')"); done("half a minute without a touch: nothing moves");
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await run("document.getElementById('again').click(); WANDERLARK.go('atlas'); document.querySelector('[data-do=turn]').click()"); assert.equal(await run("WANDERLARK.year"), 2652); assert.equal(await run("document.getAnimations().length"), 0); done("with reduced motion the years turn at once, and nothing slides");

    await size(360, 740); await run("document.getElementById('again').click()");
    for (const s of ["welcome", "menu", "route", "tour", "atlas", "window", "call"]) { await run(`WANDERLARK.go("${s}")`); assert.ok(await run("document.documentElement.scrollWidth <= innerWidth"), s + " goes sideways"); assert.notEqual(await focus(), "BODY", s); const small = await run("[...document.querySelectorAll('#panel button')].filter((b) => b.offsetParent && Math.min(b.offsetWidth, b.offsetHeight) < 24).map((b) => b.outerHTML.slice(0, 60))"); assert.deepEqual(small, [], s); }
    const m = await run("(() => { const r = document.getElementById('back-to-menu').getBoundingClientRect(); return [r.x + 9, r.y + 9]; })()"); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: m[0], y: m[1] }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await until("WANDERLARK.screen === 'menu'"); done("at 360 px every screen fits, and a finger goes back to the menu");
    assert.deepEqual(problems, []); done("no console error, no request to another host");
  });
  clearTimeout(giveUp); console.log(`${count} checks passed`);
})().catch((e) => { console.error("FAIL", e.message); process.exitCode = 1; });
