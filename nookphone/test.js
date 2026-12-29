// Test of SKERRY: node nookphone/test.js   (needs Chrome; --rules for the part without it)
// The rules first, then first days in one headless Chrome. The day has its own clock, so nothing here waits for time.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const I = require("./island.js"), ART = require("./art.js"), { PLACES, PEOPLE, RECIPES, LIFE, FAMILIES, FAVOURS, CARDS } = I;
const passed = (what) => console.log("ok  ", what);

/* ---- the rules ---- */
const help = {
  odile(w) { w.go("jetty"); assert.match(w.talk("odile").text, /no light/); w.take(0); w.go("pools"); w.take(0); w.go("orchard"); assert.equal(w.make("lantern"), false); w.take(0); assert.ok(w.make("lantern")); w.go("jetty"); assert.equal(w.talk("odile").done, "odile"); },
  ines(w) { w.go("lookout"); w.talk("ines"); assert.equal(w.findScarf(), false, "the scarf is not up here"); w.go("mouth"); assert.ok(w.findScarf()); w.go("lookout"); assert.equal(w.talk("ines").done, "ines"); },
  bram(w) { w.go("orchard"); assert.ok(w.life().includes("wren")); w.look("wren"); w.look(w.life()[1]); assert.equal(w.show("wren"), null, "nobody asked yet"); w.go("commons"); w.talk("bram"); assert.ok(w.talk("bram").show); assert.equal(w.show(Object.keys(w.G.seen)[1]).done, undefined); assert.equal(w.show("wren").done, "bram"); },
};
for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
  const w = I.WORLD(); let before = w.now(); assert.equal(w.clock(), "7:12 AM");
  order.forEach((i, n) => { assert.equal(w.away(), false); help[FAVOURS[i]](w); assert.ok(w.now() > before, "the clock never goes back"); before = w.now(); assert.equal(w.stage(), n + 1); assert.equal(w.claim(FAVOURS[i]), 200); assert.equal(w.claim(FAVOURS[i]), 0, "paid once"); });
  assert.equal(w.clock(), "9:03 PM"); assert.equal(w.away(), "end"); assert.equal(w.away(), "again"); assert.ok(w.G.done.sea);
}
passed("three favours, in any order, bring the evening; then the phone can go away");
{ const w = I.WORLD(); for (let i = 0; i < 400; i++) w.wait(); assert.equal(w.clock(), "11:39 AM"); passed("waiting never skips a part of the day"); }
{
  const w = I.WORLD(), met = new Set(), all = Object.keys(PLACES); help.odile(w); help.ines(w);
  for (const p of all) { w.go(p); for (let i = 0; i < PLACES[p].life.length * 3; i++) { w.life().forEach((l) => { met.add(l); w.look(l); }); w.wait(); } }
  assert.equal(met.size, 50); assert.ok(FAMILIES.length === 10 && FAMILIES.every(([, l]) => Object.keys(l).length === 5));
  for (let i = 0; i < 20; i++) for (const p of all) { w.go(p); w.things().forEach((t) => w.take(t.i)); } for (const id of Object.keys(RECIPES)) if (!w.G.made[id]) assert.ok(w.make(id), id);
  for (const c of CARDS) assert.ok(w.G.stamps[c.id].length >= c.marks.length - (c.id === "morning" ? 5 : 0), c.id); passed("all fifty animals can be met, all ten things made, and the cards filled");
}
{ const w = I.WORLD(); w.go("spring"); w.take(0); const n = w.G.bag.reed; assert.equal(w.take(0), null); assert.equal(w.G.bag.reed, n); w.go("jetty"); w.go("spring"); assert.ok(w.take(0), "it grows back"); }
{ const w = I.WORLD(); for (const f of ["odile", "bram", "ines", "look", "sea"]) assert.ok(w.next(f).say); assert.equal(w.next("ines").map, "ines"); w.go("lookout"); assert.equal(w.next("ines").talk, "ines"); w.talk("ines"); assert.equal(w.next("ines").app, "map"); assert.equal(I.square(1, 4).id, "E2"); assert.equal(I.square(1, 4).place, "mouth"); passed("every circle says what comes next, and the west stream ends in square E2"); }
assert.ok(Object.values(PEOPLE).every((p) => p.age >= 18)); passed("everybody is grown up");
for (const id of Object.keys(LIFE)) assert.ok(ART.animal(id).length > 200, id); for (const p of Object.keys(PLACES)) for (const s of [0, 1, 2, 3]) assert.doesNotMatch(ART.scene(p, s, { lantern: 1, kite: 1 }), /NaN|undefined/);

const files = ["index.html", "style.css", "app.js", "island.js", "art.js"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("docs/nookphone.html", "").replaceAll("/nookphone/", "");
assert.equal(files.match(/animal crossing|new horizons|nintendo|\bnook|\bmiles\b|dodo|critterpedia|resident|villager|\btimmy|\btommy|orville|\bisabelle|blathers|lalaland|sylvia|flimsy|angling|ichthyolog|crafted|\bdiy\b/i)?.[0], undefined); passed("no name or sentence of the game is in the page");
assert.equal(files.match(/fetch\(|XMLHttp|WebSocket|localStorage|sessionStorage|indexedDB|cookie|geolocation|getUserMedia|https?:\/\/(?!www\.w3\.org)/)?.[0], undefined); passed("no request, no storage");
if (process.argv.includes("--rules")) process.exit(0);

/* ---- the page ---- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs");
  setTimeout(() => { console.error("FAIL Chrome did not answer within 50 s"); process.kill(process.pid, "SIGTERM"); }, 50000).unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
    const focus = () => run(`(() => { const a = document.activeElement; return a === document.body ? "BODY" : !document.getElementById("stage").contains(a) ? "outside" : !a.checkVisibility() || a.closest("[inert]") ? "hidden" : a.dataset.k || a.dataset.act; })()`);
    const inside = async (when) => { const f = await focus(); assert.ok(!["BODY", "outside", "hidden"].includes(f), `${when}: the focus is on ${f}`); return f; };
    const press = async (k) => { const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
    const key = async (...list) => { for (const k of list) { await press(k); await inside(k); } };
    const centre = (sel) => run(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.checkVisibility()); if (!e) throw new Error("not there: " + ${JSON.stringify(sel)}); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, hit = document.elementFromPoint(x, y); if (hit !== e && !e.contains(hit)) throw new Error("covered: " + ${JSON.stringify(sel)} + " by " + (hit?.id || hit?.className?.baseVal || hit?.className)); return [x, y]; })()`);
    const click = async (k) => { const sel = /[.#\[]/.test(k) ? k : `[data-k="${k}"]`, [x, y] = await centre(sel); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); await inside(k); };
    const text = (id) => run(`document.getElementById("${id}").innerText.trim()`), view = () => run("SKERRY.S.view"), at = () => run("SKERRY.W.G.place"), to = async (k) => { await run(`SKERRY.focus(${JSON.stringify(k)}); 1`); assert.equal(await focus(), k); };
    const load = async (width, height) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }); await open("/nookphone/"); await run("document.fonts.ready.then(() => 1)"); };
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

    /* A fresh visit: nothing is clicked. */
    await load(1280, 765); assert.equal(await focus(), "today"); assert.equal(await text("title"), "Today"); assert.equal(await run("SKERRY.S.sound"), false);
    await key("Tab"); assert.equal(await run("document.activeElement.closest('#phone') && document.activeElement.dataset.k"), "stamps"); await key("Enter"); assert.equal(await view(), "stamps"); assert.equal(await run("location.pathname"), "/nookphone/"); await key("Escape"); assert.equal(await focus(), "stamps"); passed("fresh visit: the first Tab and Enter open an application, not a link of the bar");

    /* The phone has the places of the frame. */
    await key("ArrowLeft"); const box = await run(`(() => { const s = document.getElementById("stage").getBoundingClientRect(), b = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x - s.x, r.y - s.y, r.width, r.height].map(Math.round); }; return { phone: b("#shell"), two: b("[data-k=stamps]"), nine: b("[data-k=papers]"), dot: b("#dots i"), clock: b("#clock"), pills: b("#pills") }; })()`);
    for (const [id, want] of Object.entries({ phone: [224, 101, 352, 526], two: [358, 242, 82, 82], nine: [454, 448, 82, 82], dot: [375, 569, 21, 21] })) want.forEach((v, i) => assert.ok(Math.abs(box[id][i] - v) <= 2, `${id}: ${box[id]}`)); assert.ok(Math.abs(box.clock[0] + box.clock[2] / 2 - 400) < 3 && Math.abs(box.pills[0] + box.pills[2] - 1242) < 3); passed("the phone, its icons and its dots are where the frame has them");

    /* All nine, by arrows. */
    const names = []; for (const k of ["ArrowRight", "ArrowRight", "ArrowDown", "ArrowLeft", "ArrowLeft", "ArrowDown", "ArrowRight", "ArrowRight"]) { await key(k); names.push(await text("title")); } assert.deepEqual(names, ["Stamps", "Small Lives", "Bell", "Lamp", "Handmade", "Island", "Wait a While", "Papers"]);
    await key("Enter", "Enter"); assert.equal(await view(), "papers"); await key("ArrowDown", "Enter"); assert.equal(await run("SKERRY.S.name"), "Marin"); await key("Escape", "ArrowLeft", "Enter"); assert.equal(await text("clock"), "7:27 AM"); await key("ArrowUp", "Enter"); assert.ok(await run("SKERRY.S.lamp")); passed("the arrows reach the nine icons, and each does something");

    /* A favour from end to end, by keys. */
    await to("today"); await key("Enter"); assert.equal(await focus(), "t:odile"); await key("Enter"); assert.equal(await run("SKERRY.S.recipe"), "lantern");
    for (const [place, thing] of [["pools", "m:0"], ["jetty", "m:0"], ["orchard", "m:0"]]) { await key("Enter"); assert.equal(await focus(), "to:" + place); await key("Enter"); assert.equal(await at(), place); assert.equal(await view(), "scene"); await to(thing); await key("Enter", "p"); await to("today"); await key("Enter", "Enter"); }
    assert.equal(await run("document.activeElement.innerText"), "Make it"); await key("Enter"); assert.ok(await run("SKERRY.W.G.made.lantern")); await key("Enter"); assert.equal(await at(), "jetty"); assert.equal(await focus(), "p:odile"); await key("Enter"); assert.match(await text("said"), /good light/); await key("Enter"); assert.ok(await run("!!document.querySelector('[data-k=today] > i')"), "a mark on the icon"); await key("Enter", "Enter"); assert.match(await text("app"), /Pebbles for you/); assert.equal(await focus(), "thanks"); await key("Enter"); assert.equal(await run("SKERRY.W.G.claimed.odile"), true); passed("a lantern: from Today to the recipe, the map, the island and back, with Enter");

    /* The wren, shown in the book. */
    assert.equal(await focus(), "t:bram"); await key("Enter"); assert.equal(await focus(), "who:bram"); await key("Enter", "Enter"); assert.match(await text("said"), /hedge/); await key("Enter", "Enter"); await run("SKERRY.ACT.walk('orchard'); 1"); await to("a:wren"); await key("Enter"); assert.match(await text("note"), /^Wren/); await run("SKERRY.ACT.walk('commons'); 1"); await key("Enter"); assert.equal(await focus(), "book"); await key("Enter"); assert.equal(await focus(), "l:wren"); await key("Enter"); assert.equal(await focus(), "show"); await key("Enter"); assert.match(await text("said"), /bees/); passed("the wren goes from the hedge into the book, and to Bram");

    /* The scarf, by pointer, and the end of the day. */
    await click("phone"); await click("map"); await click("to:lookout"); await click("p:ines"); await click("more"); await click("bye"); await click(".pill[data-act=home]"); await click("map"); await click("sq:A1"); assert.match(await text("flag"), /Too wet/); await click("sq:E2"); assert.equal(await at(), "mouth"); await click("scarf"); await click(".pill[data-act=home]"); await click("map"); await click("who:ines"); await click("p:ines"); assert.match(await text("said"), /Sit down/); await click("phone");
    assert.equal(await text("clock"), "9:03 PM"); assert.match(await text("note"), /put that light away/); assert.equal(await run("!document.getElementById('glow')"), true); await key("Escape"); assert.equal(await view(), "end"); assert.equal(await run("getComputedStyle(document.getElementById('glow')).opacity"), "1"); await key("Enter", "Enter"); assert.match(await text("said"), /quiet day on Fennel Holm is over/);
    await click("phone"); assert.equal(await run("getComputedStyle(document.getElementById('glow')).opacity"), "0"); await click("#dots button"); assert.equal(await view(), "end"); await key("Enter"); assert.equal(await text("clock"), "7:12 AM"); assert.equal(await focus(), "today"); passed("the sea shines when the phone is away, goes dark when it is out, and a new day can begin");

    /* Nothing moves, nothing is drawn; a key is answered at once. */
    const idle = await run("(async () => { let n = 0; const raf = requestAnimationFrame; window.requestAnimationFrame = (f) => { n++; return raf(f); }; await new Promise((r) => raf(() => raf(r))); window.requestAnimationFrame = raf; const slow = []; for (const v of ['map', 'stamps', 'today', 'papers', 'handmade', 'lives']) { const twice = [0, 0].map(() => { const t = performance.now(); SKERRY.ACT.open(v); document.body.offsetWidth; return performance.now() - t; }); slow.push(Math.round(Math.min(...twice))); } return [n, document.getAnimations().length, Math.max(...slow)]; })()"); assert.deepEqual(idle.slice(0, 2), [0, 0]); assert.ok(idle[2] < 500, `an application took ${idle[2]} ms`); passed(`nothing is drawn while nothing moves; the slowest application opens in ${idle[2]} ms`);

    /* 360 px, by pointer. */
    await load(360, 640); const fits = async (when) => assert.ok(await run("document.documentElement.scrollWidth <= innerWidth && document.getElementById('app').scrollWidth <= innerWidth"), `sideways scroll: ${when}`); await fits("home");
    for (const v of ["stamps", "lives", "handmade", "map", "papers", "today"]) { await click(v); assert.equal(await view(), v); await fits(v); await click(".pill[data-act=back]"); assert.equal(await focus(), v); }
    await click("handmade"); await click("r:kite"); await fits("recipe"); await click("make"); assert.equal(await focus(), "to:spring"); await click("to:spring"); for (const k of ["p:ravi", "bye", "m:0", "m:1", "a:mayfly", "a:smooth"]) await click(k); await fits("scene"); assert.equal(await run("SKERRY.W.G.bag.reed"), 4); await click(".pill[data-act=home]"); await click("lives"); await click("l:mayfly"); await fits("page"); await click("shut"); passed("360 px, by pointer: every application, a recipe and a place");
    assert.deepEqual(problems, []); passed("no console errors and no outside requests");
  });
})().catch((e) => { console.error(e); process.exit(1); });
