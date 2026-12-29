"use strict";
/* Checks of SKYGLASS:  node furious7-gods-eye/test.js
   The first part is the case itself and the computed faces, without a page. The second one uses the page in one headless
   Chrome (tools/chrome.mjs): the clock of the page is moved by hand, and every wait is for a state. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), { Case, PEOPLE, MARKS, ORDER, STOPS } = require("./story.js"), STUDIO = require("./studio.js");
let count = 0; const ok = (name) => { count++; console.log("ok   " + name); }, test = (name, f) => { f(); ok(name); };
const NESSA = PEOPLE.findIndex((p) => p.id === "nessa"), id = (c) => PEOPLE[c.best].id;

test("the percentage lies: 99 % for a woman of 24, then for a lamp, and the right face is never first", () => {
  const c = new Case(); assert.equal(id(c), "kit"); c.search(); assert.equal(c.person.id, "kit"); assert.equal(c.confidence(c.person), 99); assert.equal(c.person.age, 24);
  c.set("years", 60); assert.equal(id(c), "marta"); assert.equal(PEOPLE.reduce((a, p) => c.confidence(p) < c.confidence(a) ? p : a).id, "nessa", "with the lamp of the photograph she is the last");
  for (let years = 0; years <= 60; years += 5) for (let lamp = -60; lamp <= 60; lamp += 5) { c.set("years", years); c.set("lamp", lamp); assert.notEqual(id(c), "nessa", `${years} years, light ${lamp}`); }
  c.set("years", 60); c.set("lamp", 50); assert.equal(id(c), "ida"); assert.ok(c.seen(PEOPLE[NESSA]) > 90 && c.seen(PEOPLE[NESSA]) > c.confidence(PEOPLE[NESSA]), "the cells tell more than the percentage");
});
test("the marks decide: only one of the six has all four, and a dark side cannot be compared", () => {
  assert.deepEqual(PEOPLE.filter((p) => ORDER.every((m) => p.same.includes(m))).map((p) => p.id), ["nessa"]); const c = new Case(); c.search(); c.pick(NESSA); assert.equal(c.check("ear").seen, false); assert.equal(c.count(), 0); assert.equal(c.yes(), false); assert.equal(c.phase, "match");
  c.set("lamp", 50); for (const m of ORDER) { const f = c.check(m); assert.ok(f.seen && f.same, m); } assert.equal(c.count(), 4); assert.equal(c.yes(), true); assert.equal(c.phase, "trace");
});
test("a wrong yes, and ruling out everybody, are no dead end", () => {
  const c = new Case(); c.search(); assert.equal(c.yes(), false); assert.match(c.reply, /Odile/); assert.ok(c.out.has(c.n)); for (let i = 0; i < 6; i++) { c.search(); c.no(); } assert.ok(c.out.size === 6 || c.out.size === 1); c.search(); assert.ok(c.person && c.finding);
});
test("four endings, a trace that can be stopped, and a switch that works at any time", () => {
  const texts = new Set(); for (const told of [true, false]) for (const off of [true, false]) { const c = new Case(); c.search(); c.pick(NESSA); c.set("lamp", 50); ORDER.forEach((m) => c.check(m)); c.yes(); while (c.phase === "trace") c.next(); assert.ok(c.knows); c.tell(told); c.power(off); assert.equal(c.phase, "done"); assert.equal(c.left, !off); texts.add(c.text); } assert.equal(texts.size, 4);
  const c = new Case(); c.search(); c.pick(NESSA); c.set("lamp", 50); ORDER.forEach((m) => c.check(m)); c.yes(); c.next(); c.stop(); assert.equal(c.phase, "tell"); assert.equal(c.knows, false); const d = new Case(); d.power(true); assert.ok(d.early && d.phase === "done");
});
test("everybody is grown up and invented; the machine keeps to its six cameras", () => { assert.equal(PEOPLE.length, 6); for (const p of PEOPLE) assert.ok(p.age >= 24 && p.name && p.place); assert.equal(STOPS.length, 4); });
test("the faces are computed: the same numbers give the same picture, sixty years and another lamp change it", () => {
  const face = (o) => STUDIO.make("face", { person: PEOPLE[NESSA].look, age: 0, w: 44, h: 48, lamp: -40, tall: 2.5, ...o }).rgba, far = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return d / a.length; }, a = face({});
  assert.equal(far(a, face({})), 0); assert.ok(far(a, face({ age: 1 })) > 6); assert.ok(far(a, face({ lamp: 52 })) > 6); const half = (q, from) => { let s = 0; for (let y = 14; y < 36; y++) for (let x = from; x < from + 9; x++) s += q[(y * 44 + x) * 4 + 1]; return s; }, dark = face({ age: 1, lamp: 52 }), open = face({ age: 1, lamp: 52, fix: 1 });
  assert.ok(half(dark, 12) < .5 * half(dark, 23), "the side away from the lamp is dark"); assert.ok(half(open, 12) > 1.6 * half(dark, 12), "the light setting opens it");
});

const files = ["index.html", "style.css", "story.js", "screens.js", "app.js", "studio.js", "world.js", "head.js", "raster.js", "type.js"], source = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(__dirname, f), "utf8")]));
test("no name of the film, no real city, nothing from outside, no camera and no storage", () => {
  for (const [f, text] of Object.entries(source)) { const t = text.replaceAll("../docs/furious7-gods-eye.html", ""); for (const word of ["furious", "god.?s eye", "universal", "ramsey", "toretto", "deckard", "shaw\\b", "hobbs", "o.conner", "los angeles", "abu dhabi", "california", "facial", "validation"]) assert.ok(!new RegExp(word, "i").test(t), `${f}: ${word}`); assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(t), f + ": address"); assert.ok(!/getUserMedia|localStorage|sessionStorage|indexedDB|\bfetch\(|XMLHttpRequest|sendBeacon|document\.cookie/.test(t), f + ": api"); }
});
test("the sheet links its source, shows no frame, and says that the machine does not exist", () => { const t = fs.readFileSync(path.join(__dirname, "../sheets/furious7-gods-eye.html"), "utf8"); assert.ok(!/(src|href)="[^"]*(refs|compare)\//.test(t)); assert.match(t, /href="https:\/\/www\.cantinacreative\.com\/film\/furious-7"/); assert.match(t, /does not exist/); });

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), slow = setTimeout(() => { console.error("FAIL Chrome does not answer: 52 s without an end"); process.kill(process.pid, "SIGTERM"); }, 52000);
  await withChrome(async ({ send, run: js, open, problems }) => {
    const until = async (what, f) => { for (let i = 0; i < 300; i++) { if (await js(f).catch(() => false)) return; await sleep(40); } assert.fail("never came: " + what); };
    const enter = async (width, height, reduced = false) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 640 }); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }] }); await open("/furious7-gods-eye/"); await js("SKYGLASS.hold(), SKYGLASS.studio.size = .3, SKYGLASS.fit(.35), 1"); };
    const key = async (name) => { const code = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowRight: 39, End: 35, F1: 112, F2: 113, F3: 114, F4: 115 }[name] ?? name.toUpperCase().charCodeAt(0), text = name === "Enter" ? "\r" : name.length === 1 ? name : undefined; for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: code, text: type === "keyDown" ? text : undefined }); };
    const on = () => js("(() => { const e = document.activeElement; return [e.id, !!e.closest('#stage'), e.textContent.trim()]; })()"), step = (s) => js(`(() => { for (let i = 0; i < ${Math.round(s * 10)}; i++) SKYGLASS.step(.1); return 1; })()`), says = () => js("document.getElementById('title').textContent + ' | ' + document.getElementById('text').textContent"), who = () => js("SKYGLASS.case.person?.id"), phase = () => js("SKYGLASS.case.phase");
    const found = async () => { await until("the face", "SKYGLASS.view.face(SKYGLASS.case.person, SKYGLASS.case)"); await step(7); };

    /* a fresh visit, nothing clicked */
    await enter(1280, 800); assert.deepEqual(await on(), ["go", true, "Search with this photograph"]); await key("Tab"); assert.deepEqual((await on()).slice(0, 2), ["years", true], "the first Tab stays in the tribute"); await js("document.activeElement.blur(), 1"); await key("Enter"); assert.equal(await phase(), "match", "Enter with no focus at all begins the search"); assert.equal((await on())[0], "go"); ok("a fresh visit: the first Tab and the first Enter act inside the tribute");

    /* the whole case with Enter, Tab and arrows, by what the page says */
    await found(); assert.match(await says(), /^99 % sure: Kit Arden, 24 \|.*82/); const enterOn = async (re) => { const [i, , text] = await on(); assert.equal(i, "go"); assert.match(text, re); await key("Enter"); assert.ok((await on())[1], "the focus stays in the tribute"); };
    await enterOn(/^Compare the hairline/); assert.match(await says(), /Hairline.*the same/); await enterOn(/^Compare the ear/); assert.match(await says(), /Ear.*a whole ear/); assert.equal(await js("SKYGLASS.pose().pct"), 99, "still 99 %"); await enterOn(/^Not her/); assert.match(await says(), /Ruled out/); assert.equal((await on())[2], "Set the years"); await key("Enter"); assert.equal((await on())[0], "years"); await key("End"); assert.equal(await js("SKYGLASS.case.years"), 60);
    await key("Enter"); await found(); assert.equal(await who(), "marta"); assert.match(await says(), /^94 % sure/); await enterOn(/^Compare/); await enterOn(/^Not her/); await enterOn(/^Set the light/); assert.equal((await on())[0], "lamp"); for (let i = 0; i < 18; i++) await key("ArrowRight"); assert.equal(await js("SKYGLASS.case.lamp"), 50); await key("Enter"); await found(); assert.equal(await who(), "ida"); assert.match(await says(), /^93 % sure/); await enterOn(/^Compare/); await enterOn(/^Not her/); assert.match(await says(), /Open the lower ones yourself/); ok("three certain answers are wrong, and the page says why");
    await key("4"); await found(); assert.equal(await who(), "nessa"); assert.match(await says(), /^72 % sure: N\. Ordway, 82/); for (let i = 0; i < 3; i++) await enterOn(/^Compare the/); assert.match(await says(), /the same/); await enterOn(/^It is her/); assert.equal(await phase(), "trace"); assert.equal(await js("SKYGLASS.S.screen"), "trace"); for (let i = 0; i < 4; i++) { await enterOn(/^Let it/); await step(2.4); } assert.match(await says(), /give my address to nobody/); assert.equal(await js("SKYGLASS.pose().way"), 4); await enterOn(/^Look from above/); assert.deepEqual(await js("[...document.querySelectorAll('#acts button')].map((b) => b.textContent)"), ["Tell Nessa who is asking", "Do not tell her"]);
    await enterOn(/^Tell Nessa/); assert.equal(await js("SKYGLASS.S.screen"), "feed"); await enterOn(/^Switch it off/); await step(4); assert.equal(await js("SKYGLASS.pose().dark"), 1); assert.match(await says(), /that is her granddaughter.*The machine is off/); await enterOn(/^Start again/); assert.equal(await phase(), "ask"); ok("the case from the photograph to the switch, only with the keyboard");

    /* the red circle, the bar and the cells where the frame has them */
    await js("SKYGLASS.act('search'), 1"); await found(); const look = await js(`(async () => { const K = SKYGLASS; K.fit(1); K.S.wipe = 1; K.draw(); K.draw(); const g = K.view.g, k = K.view.k, at = (x, y, w = 5, h = 5) => { const d = g.getImageData((x - w / 2) * k, (y - h / 2) * k, w * k, h * k).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) m[c] = Math.max(m[c], d[i + c]); return m; };
      return { left: at(252, 269), right: at(702, 269), bar: at(900, 312), after: at(1070, 306, 2, 2), name: (() => { const d = g.getImageData(716 * k, 502 * k, 90 * k, 16 * k).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 140 && d[i + 2] < 90 && d[i] > d[i + 1] * 1.2) n++; return n / d.length * 4; })(), cell: at(717, 558, 6, 8), blue: at(935, 556, 18, 12), square: at(481.3, 173, 3, 3) }; })()`);
    const red = ([r, g, b]) => r > 120 && g < 70 && b < 70; assert.ok(red(look.left) && red(look.right), "circle " + JSON.stringify(look)); assert.ok(Math.min(...look.bar) > 180); assert.ok(look.name > .08, "orange name " + look.name); assert.ok(look.blue[2] > 170 && look.blue[0] < 130, "cyan number"); assert.ok(Math.min(...look.square) > 150, "square of a mark"); ok("circle, bar, name, cells and squares stand where they stand on the frame");

    /* the pointer: a square of the face, another camera, the head */
    const click = async (x, y) => { const [cx, cy] = await js(`(() => { const r = document.getElementById("screen").getBoundingClientRect(); return [r.left + ${x} * r.width / 1440, r.top + ${y} * r.height / 600]; })()`); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: cx, y: cy, button: "left", clickCount: 1 }); };
    await click(573, 269); assert.match(await says(), /Eyebrow.*no scar/); await click(1286, 510); assert.equal(await who(), "owen"); await key("F2"); await step(9); const from = await js("SKYGLASS.S.goal"); await key("ArrowLeft"); assert.equal(await js("SKYGLASS.S.goal"), Math.max(-60, from - 6)); ok("squares, cameras and the head answer to the pointer and the keys");

    /* a switch at any time; what disappears hands the focus on */
    await key("F4"); await js("document.getElementById('no').focus(), 1"); assert.match((await on())[2], /Switch the machine off/); await key("Enter"); assert.equal((await on())[0], "go"); assert.match(await says(), /The machine is off/); ok("the machine can be switched off before anybody is found");

    /* real time: a key is answered at once, and a still screen is not drawn again */
    await js("SKYGLASS.act('again'), SKYGLASS.step(9), SKYGLASS.hold(false), 1"); await until("a quiet screen", "new Promise((r) => { const n = SKYGLASS.view.drawn; setTimeout(() => r(SKYGLASS.view.drawn === n && !SKYGLASS.busy), 220); })");
    await js("window.wait = 0, addEventListener('keydown', () => { const t = performance.now(), n = SKYGLASS.view.drawn, see = () => SKYGLASS.view.drawn > n ? window.wait = performance.now() - t : requestAnimationFrame(see); see(); }, { once: true }), 1"); await key("Enter"); await until("the answer", "window.wait > 0"); const wait = await js("SKYGLASS.hold(), window.wait"); assert.ok(wait < 500, `answer after ${wait} ms`); ok(`a key is answered in ${Math.round(wait)} ms, and nothing is drawn when nothing moves`);

    /* narrow, without motion */
    await enter(360, 740, true); await key("Enter"); await until("the face", "SKYGLASS.view.face(SKYGLASS.case.person, SKYGLASS.case)"); await step(.8); assert.match(await says(), /^99 % sure/); assert.equal(await js("SKYGLASS.pose().spin + SKYGLASS.pose().tick"), 0); await js("SKYGLASS.show('head'), 1"); await step(1); assert.equal(await js("SKYGLASS.S.yaw"), 27, "the head does not turn by itself"); await js("SKYGLASS.show('match'), 1");
    const narrow = await js("({ wide: document.documentElement.scrollWidth, low: Math.min(...[...document.querySelectorAll('#desk button, #desk input')].filter((b) => b.checkVisibility()).map((b) => b.getBoundingClientRect().height)) })"); assert.ok(narrow.wide <= 360 && narrow.low >= 43.9, JSON.stringify(narrow)); ok("360 px wide and no motion: no sideways scroll, controls of 44 px, no turning");
    assert.deepEqual(problems, []); ok("no console errors, no outside requests");
  });
  clearTimeout(slow); console.log(`${count} checks passed`);
})().catch((e) => { console.error("FAIL", e.message); process.exit(1); });
