// Test of MARGINALIA: node silo-legacy/test.js   (needs Chrome; --rules for the part without it)
// First the cipher by its rules, then one visit in one headless Chrome, with the tribute's own clock moved by hand.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const A = require("./archive.js"), TEXTS = require("./texts.js"), passed = (what) => console.log("ok  ", what);

/* ---- the rules ---- */
{
  assert.equal(TEXTS.BOOKS.filter((b) => !A.total(b)).length, 1); assert.equal(TEXTS.BOOKS[A.SLIP.book].id, "gutters"); assert.equal(TEXTS.BOOKS.length, 12); passed("one book of twelve was never lent, and it holds the slip");
  assert.equal(A.tie("FROMSIX"), A.pins.join("")); const rows = A.cross(A.pins); assert.equal(rows.length, 6); assert.equal(rows.at(-1).join(""), "FROMSIX"); assert.deepEqual(rows[2], rows[3]); passed("the seven letters, in the order of the page, cross into FROM SIX");
  for (const s of ["YOU LOOKED WHERE", "ABCXYZ"]) for (let t = 0; t < 26; t++) assert.equal(A.ring(A.ring(s, t), t), s); assert.equal(A.ring("AZ", 25), "ZA"); passed("the ring hides and finds with the same turn; at Z it is the plain mirror");
  const names = Array.from({ length: 13 }, (_, i) => A.SLIP.name.map((n) => A.letter(n, i + 1)).join("")); assert.deepEqual(names.filter((n) => n === "WREN"), ["WREN"]); assert.equal(names[5], "WREN");
  const flat = A.SLIP.numbers.flat(2); assert.equal(Math.min(...flat), 6); assert.equal(Math.max(...flat), 31); assert.deepEqual(A.SLIP.numbers.map((l) => A.ring(l.map((w) => w.map((n) => A.letter(n, 6)).join("")).join(" "), A.SLIP.top)), TEXTS.LINES); passed("the numbers of the slip give back the seven lines, and only the count from six makes a name");
}
{ /* Somebody who only does what the first button says, and turns when the sentence asks for it. */
  const W = A.start(), S = W.S; let steps = 0; const first = () => W.keys()[0][0];
  while (!S.done && steps++ < 300) { const now = W.now(); assert.ok(now.length > 10 && now.length <= 150, now); if (S.view === "shelf" && !/open it/.test(now)) W.act("next"); else if (S.view === "count" && !/WREN/.test(now)) W.act("next"); else if (S.view === "ring" && !S.reading && !/makes sense/.test(now)) W.act("prev"); else if (S.reading) W.letterRead(); else W.act(first()); }
  assert.ok(S.done); assert.deepEqual(W.shown(), TEXTS.LINES); passed("the sentence and the first button lead from the shelf to the last letter");
  W.write("Thank you, Wren!"); assert.equal(S.own, "THANK YOU WREN "); assert.equal(A.ring(W.ownNumbers().split(" / ").map((w) => w.split(" ").map((n) => A.letter(+n, 6)).join("")).join(" "), A.SLIP.top), "THANK YOU WREN"); passed("a line of one's own is hidden in the same way");
}
{ /* Edges. */
  const W = A.start(), S = W.S; W.act("prev"); assert.equal(S.sel, 11); W.act("next"); W.act("sort"); assert.equal(W.chosen().id, "knotted"); W.act("sort"); assert.equal(W.chosen().id, "knotted");
  W.open(2); assert.equal(S.slip, false); assert.equal(W.pin(), false); assert.match(W.now(), /no slip in it/); W.go("count"); assert.equal(W.count(1), false); assert.deepEqual(W.keys().map((k) => k[0]), ["back"]); W.go("ring"); assert.match(W.now(), /count them first/);
  W.go("shelf"); S.sel = 3; W.go("sheet"); assert.ok(S.slip, "the tab finds the slip too"); assert.equal(W.pin(4), true); assert.equal(W.pin(4), false); W.leaf(9); assert.equal(S.sheet, 4); W.leaf(-3); assert.equal(S.sheet, 0); assert.equal(W.pin(), false);
  W.go("count"); W.act("run"); assert.equal(S.counted, false); assert.match(W.now(), /^Not yet/); for (let i = 0; i < 20; i++) W.count(1); assert.equal(S.from, 13); for (let i = 0; i < 20; i++) W.count(-1); assert.equal(S.from, 1); W.count(5); W.run(); W.go("ring"); W.act("read"); assert.equal(S.reading, false); assert.match(W.now(), /^Not yet/); W.topTo(22); assert.equal(S.top, 22); W.act("read"); assert.equal(W.spin(1), false); W.act("skip"); assert.ok(S.done); W.act("again"); assert.ok(!S.slip && !S.done && S.view === "shelf"); passed("wrong books, wrong counts, wrong turns and the ends of every range");
}
const files = ["index.html", "style.css", "texts.js", "archive.js", "pen.js", "room.js", "views.js", "app.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("docs/silo-legacy.html", "");
assert.equal(files.match(/\bsilos?\b|legacy|judicial|algorithm|bernard|lukas|juliette|\bsolo\b|founders|\bapple\b|territory|cypher|atbash|tangled|number science|library intel|structure 0|SI\.89|khnumhotep/i)?.[0], undefined); passed("no name, code or title of the series is in the page");
assert.equal(files.match(/fetch\(|XMLHttp|WebSocket|localStorage|sessionStorage|indexedDB|cookie|geolocation|getUserMedia|https?:\/\//)?.[0], undefined); assert.ok(!/https?:/.test(fs.readFileSync(path.join(__dirname, "fonts.css"), "utf8"))); passed("no request, no storage");
if (process.argv.includes("--rules")) process.exit(0);

/* ---- the page ---- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs");
  setTimeout(() => { console.error("FAIL Chrome did not answer within 50 s"); process.kill(process.pid, "SIGTERM"); }, 50000).unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowRight: 39, F1: 112, F2: 113, F3: 114, F4: 115 };
    const key = async (...ks) => { for (const k of ks) { const v = { key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...v, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...v }); } };
    const S = (e) => run(`(() => { const M = MARGINALIA, S = M.S, W = M.W; return ${e}; })()`), now = () => run(`document.getElementById("now").textContent`), focus = () => run(`(() => { const e = document.activeElement; return e.id || e.dataset.act || e.tagName; })()`), settle = () => run("MARGINALIA.settle()");
    const mouse = (type, x, y, buttons = 0) => send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: 1 });
    /* A place of the picture, 1250 x 850, on the screen. */
    const spot = (x, y) => run(`(() => { const e = document.getElementById("glass"), b = MARGINALIA.blocks().find((q) => ${x} >= q.from[0] && ${x} < q.from[0] + q.from[2] && ${y} >= q.from[1] && ${y} < q.from[1] + q.from[3]); let r = e.getBoundingClientRect(); const at = () => r.y + b.y + (${y} - b.from[1]) * b.k; if (at() < 320 || at() > innerHeight - 20) { scrollBy(0, at() - innerHeight / 2 - 60); r = e.getBoundingClientRect(); } return [r.x + (${x} - b.from[0]) * b.k, at()]; })()`);
    const press = async (x, y) => { const p = await spot(x, y); await mouse("mousePressed", ...p, 1); await mouse("mouseReleased", ...p); };
    const until = async (e, what) => { const t = Date.now(); while (!await S(e)) assert.ok(Date.now() - t < 15000, "never came: " + what); };
    const load = async (width, height, motion) => { await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion }] }); await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 }); await open("/silo-legacy/"); await until("M.ready", "the letters"); };

    /* A fresh visit: nothing is clicked. */
    await load(1280, 800, "no-preference"); assert.equal(await focus(), "glass"); assert.equal(await run(`document.getElementById("sound").getAttribute("aria-pressed")`), "false"); assert.match(await now(), /never lent/);
    await key("Tab"); assert.equal(await focus(), "open"); assert.ok(await run(`!!document.activeElement.closest("#hand")`)); await key("Enter"); assert.equal(await S("S.view"), "sheet"); assert.equal(await run("location.pathname"), "/silo-legacy/"); assert.match(await now(), /no slip in it/); assert.equal(await focus(), "back"); passed("fresh visit: the first Tab and Enter open a book, inside the tribute");
    await until("!M.moving()", "rest"); const f0 = await S("M.frames"); await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))"); assert.equal(await S("M.frames"), f0); await run("MARGINALIA.freeze()"); passed("the page's own clock ends the change of view, and then nothing is drawn");

    /* The shelf, by key and by pointer. */
    await key("Escape"); await settle(); assert.equal(await S("S.view"), "shelf"); await key("ArrowRight"); assert.equal(await S("W.chosen().id"), "counting"); assert.ok(await S("M.moving()")); await run("MARGINALIA.skip(.2)"); assert.ok(await S("M.part('turn') > .3 && M.part('turn') < .5")); await settle();
    await press(470, 370); await settle(); assert.equal(await S("W.chosen().id"), "mirror"); await press(1162, 175); assert.equal(await S("S.sort"), "loans"); await press(1162, 154); assert.equal(await S("S.sort"), "shelf"); await press(470, 370); await settle(); assert.match(await now(), /GUTTERS was never lent/); await press(740, 570); await settle(); assert.ok(await S("S.slip && S.view === 'sheet' && S.sheet === 1")); passed("covers, loans and the book answer the pointer; the never lent book gives the slip");

    /* The sheet: seven pinholes, touched where they are drawn. */
    const pins = await S("M.hits().filter((h) => 'pin' in h[4]).map((h) => [h[0] + h[2] / 2, h[1] + h[3] / 2])"); assert.equal(pins.length, 7); for (const [i, p] of pins.slice(0, 3).entries()) { await press(...p); assert.deepEqual(await S("S.found"), [0, 1, 2].slice(0, i + 1)); } assert.match(await now(), /3 of 7/); await run(`document.getElementById("glass").focus()`); await key("Enter", "Enter", "Enter", "Enter"); assert.ok(await S("S.crossed")); await run("MARGINALIA.skip(.9)"); assert.ok(await S("M.moving()")); await settle(); assert.match(await now(), /FROM SIX/); passed("pinholes by pointer and by Enter, and the strands cross");
    await key("ArrowRight", "ArrowRight", "ArrowRight"); assert.equal(await S("S.sheet"), 4); await key("Enter"); assert.equal(await S("S.view"), "count"); await settle();

    /* The count. */
    await key("Enter"); assert.match(await now(), /^Not yet.*–WJS/); await press(644, 378); assert.equal(await S("S.from"), 2); await key("ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight"); assert.equal(await S("W.name()"), "WREN"); await key("Enter"); assert.ok(await S("S.counted && M.moving()")); await run("MARGINALIA.skip(1)"); await settle(); await key("Enter"); assert.equal(await S("S.view"), "ring"); await settle(); passed("a wrong count is said, the right one is a name, and the numbers run down the tree");

    /* The ring: dragged, touched, turned by keys and by a letter. */
    const [a, b, c] = [await spot(625, 235), await spot(669, 240), await spot(711, 256)]; await mouse("mousePressed", ...a, 1); await mouse("mouseMoved", ...b, 1); await mouse("mouseMoved", ...c, 1); await mouse("mouseReleased", ...c); assert.equal(await S("S.top"), 1, "two places with the clock"); await settle(); await key("ArrowLeft"); assert.equal(await S("S.top"), 0); await key("q"); assert.equal(await S("S.top"), 16); await settle(); const w = await S("M.hits().filter((h) => h[4].top === 22).map((h) => [h[0] + 15, h[1] + 15])[0]"); await press(...w); assert.equal(await S("S.top"), 22); await settle(); assert.equal(await S("W.trial(0)"), "YOU LOOKED WHERE"); assert.match(await now(), /makes sense/); passed("the ring turns by drag, by key, by letter and by touch");
    await run(`document.querySelector("#keys button").focus()`); await key("Enter"); await run("MARGINALIA.skip(1)"); assert.ok(await S("S.reading && S.read > 5 && S.read < 20")); assert.equal(await focus(), "skip"); for (let i = 0; i < 12 && !await S("S.done"); i++) await run("MARGINALIA.skip(1)"); assert.ok(await S("S.done")); assert.equal(await focus(), "leave"); assert.match(await run(`document.getElementById("aloud").textContent`), /THE KEY IS UNDER.*SIT BY THE STOVE.*WREN/); passed("the line is read to the end, and the focus goes to what comes next");
    await key("Enter"); assert.equal(await focus(), "line"); await send("Input.insertText", { text: "Soup" }); assert.equal(await run(`document.getElementById("own").textContent`), "10 14 08 13"); await key("Enter"); assert.match(await now(), /Nothing is kept/); await key("Escape"); assert.equal(await focus(), "leave"); await key("r"); assert.equal(await S("S.view"), "shelf"); assert.equal(await focus(), "open"); passed("a line of one's own, and a new beginning");

    /* The picture stands where the frame has it. */
    await key("F4"); await settle(); const at = await run(`(() => { const e = document.getElementById("glass"), x = e.getContext("2d"), k = e.width / 1250, p = (u, v) => [...x.getImageData(Math.round(u * k), Math.round(v * k), 1, 1).data.slice(0, 3)]; return { ratio: e.width / e.height, z: p(616, 235), dark: p(1100, 330) , gold: p(1155, 433) }; })()`); assert.ok(Math.abs(at.ratio - 1250 / 850) < .005); assert.ok(at.z[0] > 220 && at.z[2] > 170, "inner ring " + at.z); assert.ok(at.dark[0] < 50, "right side " + at.dark); assert.ok(at.gold[0] > 200 && at.gold[2] < 90, "badge " + at.gold); passed("ring, dark side and badge stand at the measured points");

    /* Less motion and a narrow window. */
    await load(360, 740, "reduce"); await key("ArrowRight", "ArrowRight", "ArrowRight"); assert.equal(await S("M.moving()"), false); await key("Enter"); assert.ok(await S("S.slip")); assert.ok(await run("document.documentElement.scrollWidth <= innerWidth")); assert.ok(await run(`[...document.querySelectorAll("#keys button")].filter((b) => !b.hidden).every((b) => b.getBoundingClientRect().height >= 40 && b.getBoundingClientRect().right <= innerWidth)`)); await run("MARGINALIA.freeze()"); const pin = await S("M.hits().filter((h) => 'pin' in h[4]).map((h) => [h[0] + h[2] / 2, h[1] + h[3] / 2])[3]"); await press(...pin); assert.deepEqual(await S("S.found"), [3]); await run(`(() => { const W = MARGINALIA.W; for (let i = 0; i < 6; i++) W.pin(); W.go("count"); W.count(5); W.run(); W.go("ring"); W.topTo(22); })()`); await settle(); await run("MARGINALIA.act('read')"); await run("MARGINALIA.skip(.1)"); assert.ok(await S("S.done")); assert.ok(await run("document.documentElement.scrollWidth <= innerWidth")); passed("360 px wide and without motion: nothing sideways, pinholes under the finger, the line at once");
    await run(`document.getElementById("sound").click()`); assert.equal(await run(`document.getElementById("sound").getAttribute("aria-pressed")`), "true"); await run("MARGINALIA.act('again')"); assert.deepEqual(problems, []); passed("sound only when asked for; no error in the console");
  });
  process.exit(0);
})().catch((e) => { console.error("FAIL", e.message, "\n" + (e.stack ?? "").split("\n").filter((l) => l.includes("test.js")).slice(0, 2).join("\n")); process.exit(1); });
