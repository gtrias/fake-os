// Test of FLATTERY: node nosedive-rating/test.js   (needs Chrome; --rules for the part without it)
// The rules first, then whole days in one headless Chrome. The page's own clock is moved by hand.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const STORY = require("./story.js"), WALL = require("./wall.js"), { PEOPLE, ROW, STEPS, DOOR } = STORY;
const passed = (what) => console.log("ok  ", what);

/* ---- the rules ---- */
const total = (d) => ROW.reduce((s, id) => s + d.G.row[id], d.G.me), walk = (d, id) => { while (d.now().id !== id) d.next(); return d; };
/* A whole day with the phone up. stars: what everybody gets; cuts: how many lines to cut at the office. */
function lived(stars, cuts = 0) {
  const d = STORY.DAY(); d.post("");
  for (const { id } of STEPS.slice(1)) { d.next(); if (id in d.G.row) assert.ok(d.rate(id, stars).after.length > 10); if (id === "crane") for (let i = 0; i < cuts; i++) assert.ok(d.cut(d.advice()[0])); }
  return d;
}
{
  const sum = total(STORY.DAY());
  for (const n of [1, 2, 3, 4, 5]) for (const c of [0, 1, 3]) assert.equal(total(lived(n, c)), sum);
  const d = STORY.DAY(); d.tap("wilma", 5); d.tap("petra", 1); assert.equal(total(d), sum); assert.equal(d.tap("petra", 5), null, "a picture is rated once");
  passed("the average of the Row never moves: whatever one gains, another pays");
}
assert.equal(lived(5).ending(), "roof"); assert.equal(lived(4).ending(), "door"); assert.equal(lived(1).ending(), "door"); assert.ok(lived(5).G.me >= DOOR);
{ const d = lived(5); assert.ok(!d.van(), "the courier loses the van to pay for it"); assert.ok(d.G.row.sunil < d.G.start.sunil); passed("five for everybody opens the door, and costs the courier his van"); }
{ const a = STORY.DAY(); walk(a, "sunil"); assert.match(a.rate("sunil", 5).after, /an hour/); const b = STORY.DAY(); walk(b, "sunil"); b.G.row.sunil = 3100; assert.match(b.rate("sunil", 5).after, /too late for the van/); }
{
  const d = STORY.DAY(); d.post("x"); d.next(); d.rate("tobias", 1); d.next(); d.rate("colette", 5); assert.equal(d.rate("colette", 5), null, "once each"); const row = JSON.stringify([d.G.row, d.G.me]);
  d.putDown(); for (const id of ["idris", "wilma"]) assert.equal(d.rate(id, 5), null); assert.equal(d.tap("petra", 5), null); assert.equal(JSON.stringify([d.G.row, d.G.me]), row); passed("with the phone down, no number moves");
  walk(d, "seven"); assert.equal(d.ending(), "street"); assert.deepEqual(d.guests().filter((g) => !g.here).map((g) => g.id), ["tobias"]); assert.equal(d.knock("colette"), null); assert.equal(d.knock("tobias"), PEOPLE.tobias.truth[0]); assert.ok(d.guests().every((g) => g.here)); passed("whoever was hurt has an empty chair, until you knock");
}
for (const end of ["roof", "door"]) { const d = lived(end === "roof" ? 5 : 2); assert.equal(d.ending(), end); d.putDown(); assert.equal(d.ending(), "street"); } passed("the table in the street can be reached from every ending");
assert.ok(Object.values(PEOPLE).every((p) => p.age >= 18 && p.truth.length === 2 && p.table && p.says)); passed("everybody is an adult, and has something true to say");
assert.equal(WALL.DISCS.length, 415); assert.ok(WALL.LINES.every((l) => l.length === 4 && l.every((v, i) => v >= 0 && v <= (i % 2 ? WALL.H : WALL.W)))); passed("the wall holds 415 traced circles and its lines");

const files = ["index.html", "style.css", "app.js", "story.js", "art.js", "wall.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("docs/nosedive-rating.html", "");
assert.equal(files.match(/black.?mirror|nosedive|netflix|reputelligent|lacie|pound\b|hoddicker|naomi|blestow|brushed suede|heaven|pelican|painting practice|mr.? rags/i)?.[0], undefined); passed("no name, person or sentence of the episode is in the page");
assert.equal(files.match(/fetch\(|XMLHttp|WebSocket|localStorage|sessionStorage|indexedDB|cookie|geolocation|getUserMedia|https?:\/\/(?!www\.w3\.org)/)?.[0], undefined); passed("no request, no storage, no camera");
if (process.argv.includes("--rules")) process.exit(0);

/* ---- the page ---- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs");
  setTimeout(() => { console.error("FAIL Chrome did not answer within 50 s"); process.kill(process.pid, "SIGTERM"); }, 50000).unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, F1: 112, F2: 113, F3: 114 };
    const key = async (k) => { const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
    const centre = (sel) => run(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.checkVisibility()); e.scrollIntoView({ block: "nearest", inline: "nearest" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, hit = document.elementFromPoint(x, y); if (hit !== e && !e.contains(hit)) throw new Error("covered: " + ${JSON.stringify(sel)}); return [x, y]; })()`);
    const mouse = (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
    const click = async (sel) => { const [x, y] = await centre(sel); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); };
    const S = (what) => run(`(() => { const A = FLATTERY, S = A.S, G = A.day.G, here = A.day.now().id; return ${what}; })()`), go = (s) => run(`FLATTERY.run(${s}, .05); 1`), text = (id) => run(`document.getElementById("${id}").innerText.trim()`);
    const focus = () => run(`(() => { const a = document.activeElement; return a === document.body ? "BODY" : !document.getElementById("stage").contains(a) ? "outside" : !a.checkVisibility() ? "hidden" : a.id || a.dataset.node || a.dataset.seat || a.getAttribute("aria-label"); })()`);
    const inside = async (when) => { const f = await focus(); assert.ok(!["BODY", "outside", "hidden"].includes(f), `${when}: the focus is on ${f}`); return f; };
    const load = async (width, height, reduce) => { await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }); await open("/nosedive-rating/"); await run("document.fonts.ready.then(() => { FLATTERY.S.frozen = true; return 1; })"); };

    /* A fresh visit: nothing is clicked. */
    await load(1200, 760); assert.equal(await focus(), "text"); await key("Tab"); assert.equal(await run("document.activeElement.closest('#phone') && document.activeElement.textContent"), "POST"); await key("Enter");
    assert.ok(await S("G.posted")); assert.equal(await run("location.pathname"), "/nosedive-rating/"); assert.equal(await inside("posted"), "on"); passed("fresh visit: the first Tab and Enter post the breakfast, not a link of the bar");

    /* The phone has the places of the frame, in hundredths of the width of its screen. */
    await run("FLATTERY.again(); FLATTERY.finish(); FLATTERY.render(); 1");
    const at = await run(`(() => { const s = document.getElementById("screen").getBoundingClientRect(), o = {}; for (const id of ["face", "photo", "field", "box"]) { const r = document.getElementById(id).getBoundingClientRect(); o[id] = [r.x - s.x, r.y - s.y, r.width, r.height].map((v) => v / s.width * 100); } o.screen = s.height / s.width; const q = document.querySelector("[data-key=q]").getBoundingClientRect(), p = document.querySelector("[data-key=p]").getBoundingClientRect(); o.pitch = (p.x - q.x) / 9 / s.width * 100; return o; })()`);
    for (const [id, want] of Object.entries({ face: [5.9, 5.6, 22, 22], photo: [5.5, 31, 87.6, 70.6], field: [5.3, 105.3, 87.7, 21.7], box: [5.3, 130.3, 87.7, 53.6] })) at[id].forEach((v, i) => assert.ok(Math.abs(v - want[i]) < .7, `${id}: ${at[id]}`));
    assert.ok(Math.abs(at.screen - 1.914) < .01 && Math.abs(at.pitch - 8.47) < .1); passed("the phone keeps the places measured on the frame");

    /* Writing, with keys and with the letters of the screen. */
    await run("document.getElementById('text').select(); 1"); await key("t"); await click("[data-key=e]"); await click("[data-key=a]"); assert.match(await run("document.getElementById('text').value"), /^tea$/i); assert.equal(await focus(), "text"); await key("Enter"); assert.match(await S("G.text"), /^tea$/i); passed("the breakfast can be written on both keyboards");

    /* A day of stars, by keys. The person's number rolls first, then yours. */
    await key("Enter"); assert.equal(await S("!S.move"), true, "Enter ends the movement"); await key("Enter"); assert.equal(await S("here"), "tobias"); await inside("tobias");
    await key("3"); await key("ArrowRight"); await key("ArrowRight"); assert.equal(await S("S.stars"), 5); await key("Enter"); assert.equal(await inside("given"), "on"); const nums = () => run("[...document.querySelectorAll('#moves strong')].map((e) => e.innerText.replace(/\\s/g, ''))");
    assert.deepEqual(await nums(), ["4.312", "3.604", "3.202", "4.230"]); await go(1.2); assert.deepEqual(await nums(), ["4.358", "3.558", "3.172", "4.230"]); await go(1.1); assert.deepEqual(await nums(), ["4.358", "3.558", "3.172", "4.260"]); assert.equal(await S("S.move"), null); assert.match(await text("after"), /midnight/); passed("a rating travels: their number rolls, somebody pays, then yours comes back");
    await key("Enter"); await key("2"); await key("ArrowUp"); assert.deepEqual(await S("G.given.colette.stars"), 2); await run("FLATTERY.finish(); 1"); await key("F2"); await inside("profile"); await key("ArrowLeft"); assert.equal(await S("S.tab"), "people"); assert.equal(await run("document.querySelectorAll('#gbody li').length"), 7); await click("#find"); await key("b"); await key("a"); await key("k"); assert.equal(await run("document.querySelectorAll('#gbody li').length"), 1);
    await click("#g-pictures"); await click("[data-tap='petra:5']"); assert.equal(await S("G.taps.petra"), 5); await inside("a picture rated"); await key("Escape"); assert.equal(await S("S.view"), "day"); assert.equal(await inside("back"), "on"); passed("the profile: tabs, finding somebody, stars on a picture, and back");
    await key("Enter"); await key("5"); await key("Enter"); await run("FLATTERY.finish(); 1"); await key("Enter"); assert.equal(await S("here"), "orla"); await key("5"); await key("Enter"); assert.match(await text("line"), /Nobody to give them to/); await inside("no stars for her"); await click("#give"); assert.equal(await S("here"), "crane"); await inside("office");
    await key("Enter"); assert.equal(await S("S.view"), "wall"); const lowest = await S("A.day.advice()[0]"); await inside("wall"); await key("Enter"); assert.deepEqual(await S("G.cuts"), [lowest]); await inside("cut"); await key("Escape"); assert.equal(await S("here"), "sunil");
    for (const id of ["sunil", "wilma", "petra"]) { assert.equal(await S("here"), id); await inside(id); await key("5"); await key("Enter"); await run("FLATTERY.finish(); 1"); await key("Enter"); }
    assert.equal(await S("S.view"), "end"); assert.match(await text("etitle"), /door/); assert.equal(await inside("seven"), "godown"); await key("Enter"); assert.match(await text("etitle"), /long table/); await inside("street"); await key("ArrowRight"); passed("a day of stars, by keys alone, ends at the door, and then in the street");
    for (let i = 0; i < 20 && !/Everybody/.test(await text("etitle")); i++) { if (await focus() === "knock") await key("Enter"); else if (await run("/^Empty/.test(document.activeElement.getAttribute('aria-label'))")) await key("Enter"); else await key("ArrowRight"); await inside("table"); }
    assert.match(await text("etitle"), /Everybody sat down/); await click("#see"); assert.ok(await S("S.curve")); await inside("curve"); await click("#out"); assert.equal(await S("S.view"), "end"); await click("#again"); assert.deepEqual(await S("[here, G.posted, S.view]"), ["desk", false, "day"]); assert.equal(await inside("again"), "text"); passed("knocking fills the empty chairs: everybody sat down");

    /* Sliding: the phone follows the hand, and a short slide gives nothing. */
    await run("FLATTERY.post(); FLATTERY.finish(); FLATTERY.next(); 1"); const [x, y] = await centre("#stars button:nth-child(4)");
    await mouse("mousePressed", x, y); await mouse("mouseMoved", x, y - 40); assert.ok(await S("S.slide > 30")); assert.match(await run("document.getElementById('phone').style.transform"), /matrix3d/); await mouse("mouseReleased", x, y - 40); assert.deepEqual(await S("[S.stars, S.mode, S.slide]"), [4, "rate", 0]);
    await mouse("mousePressed", x, y); await mouse("mouseMoved", x, y - 60); await mouse("mouseMoved", x, y - 130); await mouse("mouseReleased", x, y - 130); assert.equal(await S("G.given.tobias.stars"), 4); await inside("slid"); passed("sliding the phone up gives the stars; a short slide does not");

    /* Nothing moves, nothing is drawn; and a key is answered at once. */
    const idle = await run("(async () => { FLATTERY.finish(); FLATTERY.S.frozen = false; let n = 0; const raf = requestAnimationFrame; window.requestAnimationFrame = (f) => { n++; return raf(f); }; await new Promise((r) => setTimeout(r, 200)); window.requestAnimationFrame = raf; FLATTERY.S.frozen = true; const t = performance.now(); FLATTERY.next(); return [n, performance.now() - t]; })()"); assert.equal(idle[0], 0); assert.ok(idle[1] < 500, `a new scene took ${idle[1]} ms`); passed(`nothing is drawn while nothing moves; a new scene takes ${Math.round(idle[1])} ms`);

    /* 360 px, reduced motion, by pointer, with the phone down from the bench on. */
    await load(360, 640, true); assert.equal(await S("S.move"), null); const fits = async (when) => assert.ok(await run("document.documentElement.scrollWidth <= innerWidth"), `sideways scroll: ${when}`);
    await fits("write"); await click("[data-key=post]"); assert.equal(await S("S.move"), null, "no movement"); for (const n of [5, 1, 4]) { await click("#on"); await click(`#stars button:nth-child(${n})`); assert.equal(await S("S.stars"), n); await fits("rate"); await click("#give"); await inside("given"); }
    await click("#on"); await click("#down"); assert.ok(await S("G.down && G.heard.orla === 1")); assert.match(await text("said"), /table in the street/); await fits("talk"); await click("#stay"); assert.match(await text("said"), /long table/);
    const before = await S("JSON.stringify([G.me, G.row])"); for (const id of ["crane", "sunil", "wilma", "petra"]) { await click("#leave"); assert.equal(await S("here"), id); await click("#stay"); await inside(id); } await click("#leave");
    assert.equal(await S("JSON.stringify([G.me, G.row])"), before); assert.match(await text("etext"), /One chair is empty/); await click("[data-seat=colette]"); await click("#knock"); assert.match(await text("etitle"), /Everybody sat down/); await fits("table"); await click("[data-seat=petra]"); assert.match(await text("esaid"), /nobody filmed it/);
    for (const v of ["glass", "wall"]) { await run(`FLATTERY.go("${v}"); 1`); await fits(v); await inside(v); } passed("360 px, reduced motion, by pointer: the phone goes down, and everybody sits down");
    assert.deepEqual(problems, []); passed("no console errors and no outside requests");
  });
})().catch((e) => { console.error(e); process.exit(1); });
