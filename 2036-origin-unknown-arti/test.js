"use strict";
/* node 2036-origin-unknown-arti/test.js
   First the rules and the camera, without a browser; then the page in one headless Chrome, with real keys, a real mouse and real touches.
   The page's clock is moved on by the test, so nothing waits for it. Needs Chrome. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { Night, NIGHT, OWN, BY, WHO } = require("./story.js"), { Camera, RING, GLASS, SIDE, FRONT, PANE } = require("./scene.js");
let count = 0;
const done = (name) => { count++; console.log("ok   " + name); }, test = (name, f) => { f(); done(name); };
const good = (d) => Object.keys(d.alts).find((k) => !d.alts[k][1]);
const put = (n, what, alt, who) => { n.choose("what", what); if (alt) n.choose("alt", alt); if (who) n.choose("who", who); return n.ask(); };
const whole = (n, d, change, deep = 2) => { assert.ok(put(n, d.id, good(d), d.who).whole, d.id); for (let i = 0; i < deep; i++) n.deeper(); n.sign(change); };

test("a poor question gets a true and useless answer; each part that is missing is asked for", () => {
  const n = new Night(); assert.equal(n.ask().say, "Because it was better."); assert.equal(put(n, "sleep").say, "Because she was asleep."); assert.match(put(n, "sleep", "wake").say, /For whom\?$/); assert.equal(n.clock, "06:09");
  const m = new Night(); m.choose("who", "eels"); assert.match(m.ask().say, /for the eels\. Which one\?$/); assert.match(put(m, "turbine", null, "eels").say, /Rather than what\?$/); assert.equal(m.phase, "ask");
});
test("every wrong side has its reason, every line has one good question, and only that one opens", () => {
  for (const d of OWN) {
    assert.equal(Object.values(d.alts).filter((a) => !a[1]).length, 1, d.id); assert.equal(d.deep.length, 3);
    for (const alt of Object.keys(d.alts)) for (const who of Object.keys(WHO)) { const n = new Night(), r = put(n, d.id, alt, who), right = alt === good(d) && who === d.who; assert.equal(r.whole, right, [d.id, alt, who].join()); assert.equal(n.phase, right ? "deep" : "ask"); assert.ok(r.say.length > 20 && r.say.length < 190, r.say); assert.doesNotMatch(r.say, /undefined|\bme\b.*\bmyself\b.*\bme\b/); }
  }
  for (const d of NIGHT.filter((d) => d.did)) assert.equal(put(new Night(), d.id, null, "mill").say, d.did);
});
test("a side that holds is remembered, and so is one that does not", () => {
  const n = new Night(); put(n, "gate", "one", "farm"); assert.deepEqual(n.holds, { what: true, alt: false, who: true }); n.choose("alt", "half"); assert.deepEqual(n.holds, { what: true, alt: null, who: true });
  n.choose("what", "crew"); assert.equal(n.pick.who, null); n.choose("what", "gate"); assert.equal(n.pick.who, "farm"); assert.equal(n.pick.alt, null); assert.ok(n.choose("alt", "half") ?? n.ask().whole);
});
test("TRIVET does not say that there is more: who signs early is told at the end what was left", () => {
  const n = new Night(); whole(n, BY.gate, false, 0); for (const d of OWN) if (d.id !== "gate") whole(n, d, true); assert.equal(n.phase, "back"); n.choose("who", "town"); n.answer();
  const r = Object.fromEntries(n.report.map((r) => [r.d.id, r])); assert.equal(r.gate.left, 2); assert.equal(r.boat.left, 0); assert.match(r.gate.text, /full/); assert.match(r.boat.text, /cabin roof/, "the boat meets the water of gate three");
});
test("with the gate shut the boat has its air; the last question is TRIVET's own and needs an answer", () => {
  const n = new Night(); for (const d of OWN) whole(n, d, d.id !== "turbine"); assert.equal(n.phase, "back"); assert.equal(n.mine.id, "crew"); assert.equal(n.answer(), null); n.choose("who", "self"); assert.match(n.answer(), /^For you\./); assert.equal(n.phase, "report"); assert.match(n.report.at(-1).text, /air to spare/);
});
test("twenty questions: then it is seven o'clock, whatever is open", () => {
  const n = new Night(); let r; for (let i = 0; i < 20; i++) { assert.equal(n.left, 20 - i); r = n.ask(); } assert.ok(r.late); assert.equal(n.clock, "07:00"); n.close(); assert.equal(n.phase, "report"); assert.ok(n.report.every((r) => r.verdict === "not asked"));
  const m = new Night(); for (let i = 0; i < 19; i++) m.ask(); const l = put(m, "boat", "down", "boat"); assert.ok(l.whole && !l.late); m.sign(true); assert.equal(m.phase, "back");
});
test("the drawing keeps the measures of the frames: glass, ring and triangle of render 0019, within 6 px of 1600", () => {
  const c = new Camera().set({ px: 800, py: 450, f: 1791.5, x: -.122, y: .266, z: 4.285, yaw: -.032, pitch: .061, roll: .033 }), box = (p) => [Math.min(...p.filter((_, i) => i % 2 === 0)), Math.max(...p.filter((_, i) => i % 2 === 0))];
  const near = (a, b) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 6), a.map(Math.round) + " and not " + b); near(box(c.circle(GLASS, PANE)), [403, 1054]); near(box(c.circle(RING, FRONT)), [369, 1093]);
  near([c.at(0, -SIDE, PANE).X, c.Y], [739, 267]); near([c.at(-SIDE * .866, SIDE * .5, PANE).X], [459]); near([c.at(SIDE * .866, SIDE * .5, PANE).X], [985]);
});
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), src = ["index.html", "style.css", "story.js", "scene.js", "app.js"].map(read).join("\n").replace(/docs\/2036-origin-unknown-arti\.\w+/g, "");
test("nothing of the film in the interface, no request to another place, sound off", () => {
  assert.doesNotMatch(src, /\barti\b|a\.r\.t\.i|origin|2036|unknown|sackhoff|cree\b|territory|gravitas|navigator|\bmars\b|martian|little red|mackenzie|wilson|\bcube\b/i);
  assert.doesNotMatch(src, /https?:\/\/|fetch\(|XMLHttp|import\(|@import|refs\/|compare\/render/); assert.match(read("index.html"), /id="sound" aria-pressed="false"/);
});

/* ---------- the page ---------- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs");
  const giveUp = setTimeout(() => { console.error("FAIL Chrome did not answer in 55 s"); process.exitCode = 1; process.emit("SIGTERM", "SIGTERM"); }, 55000); giveUp.unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const CODES = { Enter: 13, Tab: 9, ArrowDown: 40 };
    const key = async (...ks) => { for (const k of ks) for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: CODES[k], text: k === "Enter" && type === "keyDown" ? "\r" : undefined }); };
    const until = async (e) => { for (let i = 0; i < 500; i++) { if (await run(e)) return; await new Promise((r) => setTimeout(r, 15)); } throw new Error("never: " + e); };
    const focus = () => run("document.activeElement.id || document.activeElement.name || document.activeElement.tagName"), said = () => run("document.getElementById('say').textContent"), N = (e) => run("TRIVET.night." + e), go = (s) => run(`TRIVET.advance(${s})`);
    const inside = () => run("document.querySelector('main').contains(document.activeElement)"), sideways = () => run("document.documentElement.scrollWidth - innerWidth");
    /* the middle colour of the lit points in the glass */
    const light = () => run("(() => { const v = document.getElementById('view'), s = document.getElementById('slot').getBoundingClientRect(), r = v.getBoundingClientRect(), k = v.width / r.width, d = v.getContext('2d').getImageData((s.x - r.x + s.width * .3) * k, (s.y - r.y) * k, s.width * .4 * k, s.height * k).data, t = [0, 0, 0, 0]; for (let i = 0; i < d.length; i += 16) { const a = Math.max(d[i], d[i + 1], d[i + 2]), b = Math.min(d[i], d[i + 1], d[i + 2]); if (a > 120 && a - b > 90) { t[0] += d[i]; t[1] += d[i + 1]; t[2] += d[i + 2]; t[3]++; } } return t.map((v, i) => i < 3 ? v / (t[3] || 1) : v); })()");
    /* keys alone: to a side of the question, and down to an option */
    const choose = async (side, id) => { for (let i = 0; i < 9 && await focus() !== side; i++) await key("Tab"); assert.equal(await focus(), side); for (let i = 0; i < 10 && await run(`document.querySelector("[name=${side}]:checked")?.value`) !== id; i++) await key("ArrowDown"); assert.equal(await run(`document.querySelector("[name=${side}]:checked").value`), id); };
    await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 660, deviceScaleFactor: 1, mobile: false }); await open("/2036-origin-unknown-arti/");

    /* the page's own clock, once */
    await until("TRIVET.pictures > 0"); assert.equal(await focus(), "stage"); let wait = 1e9; // the best of three: other work on the machine is not the page's
    for (let i = 0; i < 3 && wait >= 300; i++) { const n0 = await run("TRIVET.pictures"), t0 = performance.now(); await key("Enter"); assert.equal(await said(), "Because it was better."); await until(`TRIVET.pictures > ${n0}`); wait = Math.min(wait, performance.now() - t0); await until("(async () => { const n = TRIVET.pictures; await new Promise((r) => setTimeout(r, 90)); return TRIVET.pictures === n; })()"); }
    assert.ok(wait < 500, `Enter had its picture after ${wait | 0} ms`); assert.equal(await focus(), "stage"); await key("Tab"); assert.equal(await focus(), "what"); assert.ok(await inside()); done(`a fresh visit: Enter asks, Tab goes to the question, never to the bar (${wait | 0} ms)`);
    await run("document.getElementById('again').click()"); assert.equal(await focus(), "stage");
    await run("TRIVET.hold(); document.head.append(Object.assign(document.createElement('style'), { textContent: '.w { animation: none !important }' }))"); await go(3); const [r, g, b, lit] = await light(); assert.ok(lit > 40 && g > 1.8 * r && b > r, `at rest: ${[r, g, b, lit]}`); done("at rest the dots are green and blue, nothing is red");

    /* the whole night with keys alone */
    for (const [i, d] of OWN.entries()) {
      await choose("what", d.id);
      if (!i) { await choose("alt", "full"); await choose("who", "town"); await key("Enter"); assert.equal(await run("TRIVET.busy"), true); await key("Enter"); assert.equal(await N("asked"), 1, "one question at a time"); await go(.8); const a = await light(); assert.ok(a[0] > a[2] * 2 && a[1] > a[2] * 2, "amber while it thinks: " + a); await go(2); assert.match(await said(), /River order 4 forbids it\. The town paid/); assert.equal(await run("document.querySelectorAll('.opt.no').length"), 2); assert.equal(await focus(), "who"); await run("document.querySelector('[name=alt]').focus()"); }
      await choose("alt", good(d)); await choose("who", d.who); await key("Enter"); await go(2); assert.equal(await N("phase"), "deep"); assert.equal(await focus(), "deeper"); assert.equal(await said(), d.deep[0]);
      if (!i) { const a = await light(); assert.ok(a[1] > 1.15 * a[0] && a[1] > 2 * a[2], "lime when it is open: " + a); }
      await key("Enter"); assert.equal(await said(), d.deep[1]); await key("Enter"); assert.equal(await focus(), "stand", "the button that goes away gives its focus"); assert.equal(await run("document.querySelectorAll('#steps li').length"), 3);
      if (d.id === "gate") { await go(2); const a = await light(); assert.ok(a[0] > 1.6 * a[1] && a[2] > a[1], "pink where it was wrong: " + a); }
      if (i) await key("Tab"); await key("Enter"); assert.equal(await N(`signed.${d.id}`), i ? "changed" : "stands"); assert.equal(await focus(), i < 4 ? "what" : "who"); await go(1);
    }
    await go(3); const a = await light(); assert.ok(a[2] > 1.6 * a[0] && a[1] > a[0], "cyan when it asks: " + a); assert.match(await run("document.getElementById('question').textContent"), /have the crew told the reason rather than let it stand for/);
    await key("Enter"); assert.equal(await N("phase"), "back"); assert.match(await said(), /^For whom\?/); await choose("who", "mill"); await key("Enter"); assert.equal(await N("phase"), "report"); assert.equal(await focus(), "over"); assert.match(await run("document.getElementById('report').textContent"), /cellar of the mill is draining.*air to spare/); assert.match(await run("document.getElementById('sum').textContent"), /6questions5of them whole0things/);
    done("the whole night with Tab, arrows and Enter: five lines, its own question, the sheet at 07:20");
    await key("Enter"); assert.equal(await N("asked"), 0); assert.equal(await focus(), "stage"); done("again: a new night, and the keyboard is never lost");

    /* the mouse on the glass */
    const corner = (i) => run(`(() => { const s = TRIVET.scene, v = document.getElementById("view"), r = v.getBoundingClientRect(), k = v.width / r.width; TRIVET.draw(); const p = s.wall(${i}, .5, .02); return [r.x + p.X / k, r.y + p.Y / k]; })()`);
    const click = async ([x, y]) => { for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
    const button = (id) => run(`(() => { const e = document.querySelector(${JSON.stringify(id)}), r = (e.closest("label") ?? e).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    await go(2); await click(await button("[value=gate]")); await go(2);
    for (const [i, side] of [[1, "alt"], [2, "who"], [0, "what"]]) { await click(await corner(i)); assert.equal(await focus(), side); await go(2); }
    for (const v of ["half", "farm"]) await click(await button(`[value=${v}]`)); await click(await button("#go")); await go(3); await click(await corner(1)); assert.equal(await said(), BY.gate.deep[1]); await click(await button("#change")); assert.equal(await N("signed.gate"), "changed"); done("mouse: the sides of the triangle lead to the parts of the question; the open tunnel goes deeper");

    /* nothing moves: nothing is drawn */
    await go(40); await run("TRIVET.release()"); await until("(async () => { const n = TRIVET.pictures; await new Promise((r) => setTimeout(r, 600)); return TRIVET.pictures === n; })()"); await run("TRIVET.hold()"); done("half a minute after the last touch no picture is drawn");

    /* the ground: the drawing once had a box behind the head, from 19 to 76 % of the width and from 20 % of the height down.
       Four strips across each old edge, below the lamps; what counts is the step in the middle, without the slope of the soft lights. */
    const steps = [];
    for (const [width, height] of [[1366, 850], [1440, 900], [1920, 1080], [360, 740]]) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width === 360 }); await run("document.getElementById('again').click(); TRIVET.advance(3); TRIVET.draw()");
      const [left, right, top] = await run(`(() => { const v = document.getElementById("view"), c = v.getContext("2d"), w = v.width, h = v.height;
        const mean = (x, y, a, b) => { const d = c.getImageData(Math.round(x), Math.round(y), Math.round(a), Math.round(b)).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2]; return n / d.length * 4 / 3; };
        const step = (f) => { const [a, b, d, e] = [-11, -6, 2, 7].map(f); return d - b - ((b - a) + (e - d)) / 2; };
        return [step((o) => mean(w * .19 + o, h * .5, 4, h * .45)), step((o) => mean(w * .76 + o, h * .5, 4, h * .45)), step((o) => mean(w * .2, h * .2 + o, w * .05, 4))]; })()`);
      steps.push(`${width}: ${[left, right, top].map((n) => n.toFixed(2)).join(" ")}`); if ([left, right, top].some((n) => Math.abs(n) > .9)) problems.push("a box behind the head, " + steps.at(-1));
    }
    assert.deepEqual(problems, []); done(`the ground is one surface, no step where the box was, of 255 (${steps.join(", ")})`);

    /* 360 px, fingers, less motion */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await open("/2036-origin-unknown-arti/"); await run("TRIVET.hold()");
    const small = () => run("[...document.querySelectorAll('main button, main label')].filter((e) => e.checkVisibility()).filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.height < 44 || e.scrollWidth > e.clientWidth + 1; }).map((e) => e.textContent)");
    const tap = async (q) => { await run(`document.querySelector(${JSON.stringify(q)}).closest("label, button").scrollIntoView({ block: "center" })`); const [x, y] = await button(q); assert.ok(await run(`(() => { const e = document.querySelector(${JSON.stringify(q)}); return (e.closest("label") ?? e).contains(document.elementFromPoint(${x}, ${y})); })()`), "nothing covers " + q); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    for (const q of ["[value=sleep]", "[value=wake]", "[value=self]"]) { await tap(q); await until(`document.querySelector("${q}").checked`); } assert.deepEqual([await sideways(), await small()], [0, []]); await tap("#go"); await until("TRIVET.busy"); await go(1);
    assert.equal(await said(), BY.sleep.deep[0]); assert.ok(await run("(() => { const r = document.getElementById('say').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()"), "the answer is in sight"); await tap("#deeper"); await until("TRIVET.night.heard.sleep === 2"); await tap("#deeper"); await until("TRIVET.night.heard.sleep === 3"); assert.deepEqual([await sideways(), await small()], [0, []]);
    await tap("#stand"); await until("TRIVET.night.signed.sleep === 'stands'"); await go(.1); const p = await run("(() => { const v = document.getElementById('view'), f = () => v.getContext('2d').getImageData(0, 0, v.width, v.height).data.reduce((n, x) => (n * 31 + x) | 0, 7), a = f(); TRIVET.advance(3); return a === f(); })()"); assert.ok(p, "the dots stand still"); done("360 px, fingers, less motion: everything fits, the answer is in sight, the dots stand still");
    assert.deepEqual(problems, []); done("no error in the console and no request to another place");
  });
  clearTimeout(giveUp); console.log(`${count} tests passed`);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
