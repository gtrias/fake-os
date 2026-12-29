"use strict";
/* node ex-machina-bluebook/test.js
   First the search engine and the rules, without a browser; then the page in one headless Chrome: a fresh visit to the
   end with real keys, the windows with a real mouse, and a visit with real touches at 360 px and less motion. LINNET is
   moved on by the test, so nothing waits for it. Needs Chrome. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { PAGES, TABS, Lodestar, hours } = require("./web.js"), { QUESTIONS, LETTERS, ENDINGS, Visit } = require("./story.js");
let count = 0;
const done = (name) => { count++; console.log("ok   " + name); }, test = (name, f) => { f(); done(name); };
const talked = () => { const v = new Visit(); v.call("Ann"); while (!v.talked) v.answer(0); return v; };
const marked = (change = {}) => { const v = talked(); for (const q of QUESTIONS) { v.seen.add(q.id); v.mark(q.id, change[q.id] ?? q.from); } return v; };

/* ---------- the engine ---------- */
test("the log really tells where each question comes from", () => {
  for (const q of QUESTIONS) {
    const { before, same } = new Lodestar().ask(q.text);
    if (q.from === "people") assert.ok(before > 10000, q.id);
    if (q.from === "planted") { assert.equal(before, 1); assert.match(same.note, /Sallow Point/); }
    if (q.from === "own") assert.equal(before, 0);
  }
});
test("search: other words find the same page, a new question is kept, asking again counts", () => {
  const l = new Lodestar(), first = (text) => l.look(text).pages[0]?.id;
  assert.equal(first("milk"), "milk"); assert.equal(first("night trains"), "train"); assert.equal(first("say yes"), "yes"); assert.equal(first("operation"), "memory");
  assert.equal(l.look("what is a LINNET").same.text, "What is a linnet?"); assert.ok(l.look("lonely computers").near[0].entry.text.includes("lonely"));
  assert.deepEqual([l.ask("purple giraffes").before, l.ask("Purple giraffes?").before, l.ask("purple giraffes").before], [0, 1, 2]);
  const none = l.look("zzz"); assert.equal(none.pages.length + none.near.length, 0); assert.equal(none.same, null);
  assert.ok(l.look("falls", "images").pages.every((p) => p.tabs.includes("images")));
  for (const odd of ["", "   ", "???", "<b>", "constructor", "a".repeat(500)]) l.ask(odd);
});
test("the invented web: every kind has pages, every link leads somewhere", () => {
  const ids = PAGES.map((p) => p.id); assert.equal(new Set(ids).size, ids.length);
  for (const kind of TABS) assert.ok(PAGES.some((p) => p.tabs.includes(kind)), kind);
  for (const p of PAGES) { assert.match(p.site, /\.lode$/); for (const [, to] of p.text.join(" ").matchAll(/\[\[(\w+)\|/g)) assert.ok(ids.includes(to), `${p.id} to ${to}`); }
  for (const when of ["morning", "day", "evening", "night", "02"]) { const h = hours(when, 9); assert.equal(h.length, 24); assert.equal(Math.max(...h), 1); }
});

/* ---------- the visit ---------- */
test("order: no mark without looking, no report without marks, no door without a right report", () => {
  const v = new Visit(); assert.equal(v.next.go, "talk"); assert.equal(v.report(), false); assert.equal(v.choose("open"), false);
  assert.deepEqual(v.call("   "), ["Thank you, Reader. Something small first."]); assert.equal(v.which(QUESTIONS[1].text), null, "not asked yet");
  const w = talked(); assert.equal(w.mark("milk", "people"), false); assert.equal(w.next.go, "look"); w.seen.add("milk"); assert.ok(w.mark("milk", "people")); assert.equal(w.next.id, "memory"); assert.equal(w.report(), false);
});
test("a wrong report comes back with the number of wrong marks, and can be put right", () => {
  const v = marked({ memory: "own", four: "people" }); assert.ok(v.report()); assert.equal(v.right, false); assert.match(LETTERS[v.letters[0]].text[0], /^Two marks do not/); assert.equal(v.next.id, "memory"); assert.equal(v.choose("open"), false);
  v.mark("memory", "people"); assert.equal(v.next.id, "four"); v.mark("four", "own"); assert.equal(v.next.go, "report"); assert.ok(v.report()); assert.ok(v.right); assert.deepEqual(v.letters.slice(0, 2), ["friday", "right"]);
});
test("both ends can be reached, once", () => { for (const how of ["open", "shut"]) { const v = marked(); v.report(); assert.equal(v.next.go, "door"); assert.ok(v.choose(how)); assert.equal(v.choose("open"), false); assert.equal(v.next.go, "again"); assert.equal(ENDINGS[how][1].length, 3); } });
test("LINNET answers anything: a subject, a question of the log, or nothing near", () => { const v = talked(), l = new Lodestar(); assert.match(v.talk("are you persuading me?", l)[1], /with you, Ann/); assert.match(v.talk("is my phone listening", l)[0], /881,240 asked/); assert.match(v.talk("qwerty", l)[0], /nothing near/); });

/* ---------- what must not be here ---------- */
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), FILES = ["index.html", "style.css", "web.js", "story.js", "app.js"], src = FILES.map(read).join("\n").replace(/docs\/ex-machina-bluebook\.\w+/g, "");
test("nothing of the film in the interface, and no request to another place", () => {
  for (const n of ["blue ?book", "bb\\+", "ex[ _]machina", "deus", "nathan", "caleb", "\\bava\\b", "kyoko", "garland", "territory", "turing", "davies", "taylor", "arc systems", "messagebox", "mr_ft", "cc_pd", "alb_m", "pdp_", "pwer", "host_grid", "myclass", "myobject", "crujd", "mindepth", "usa only"]) assert.doesNotMatch(src, new RegExp(n, "i"), n);
  assert.doesNotMatch(src, /https?:\/\/|fetch\(|XMLHttp|import\(|@import/);
  for (const [, f] of src.matchAll(/(?:url\(|src=")([\w.-]+\.\w+)/g)) assert.ok(fs.existsSync(path.join(__dirname, f)), f);
  assert.match(read("index.html"), /id="sound" aria-pressed="false"/);
});

/* ---------- the page ---------- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs");
  const giveUp = setTimeout(() => { console.error("FAIL Chrome did not answer in 50 s"); process.exitCode = 1; process.emit("SIGTERM"); }, 50000); giveUp.unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const CODES = { Enter: 13, Tab: 9, Escape: 27, F1: 112, F2: 113, F4: 115, ArrowLeft: 37, ArrowDown: 40 };
    const key = async (...keys) => { for (const k of keys) { const windowsVirtualKeyCode = CODES[k] ?? k.toUpperCase().charCodeAt(0); await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode }); } };
    const type = (text) => send("Input.insertText", { text }), text = (q) => run(`document.querySelector(${JSON.stringify(q)}).textContent`), focus = () => run("document.activeElement.id || document.activeElement.textContent"), V = (e) => run(`GLASSHOUSE.visit.${e}`), front = () => run("GLASSHOUSE.front()");
    const middle = (q) => run(`(() => { const e = document.querySelector(${JSON.stringify(q)}); e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    const mouse = (type_, [x, y]) => send("Input.dispatchMouseEvent", { type: type_, x, y, button: "left", buttons: type_ === "mouseReleased" ? 0 : 1, clickCount: 1 }), click = async (q) => { const p = await middle(q); await mouse("mousePressed", p); await mouse("mouseReleased", p); };
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.GLASSHOUSE_HOLD = true;" });
    await send("Emulation.setDeviceMetricsOverride", { width: 1100, height: 700, deviceScaleFactor: 1, mobile: false });

    /* keys, from a fresh visit, with no click before */
    await open("/ex-machina-bluebook/"); assert.equal(await focus(), "search");
    await key("Tab"); assert.equal(await focus(), "show-all"); assert.ok(await run("document.querySelector('main').contains(document.activeElement)")); await key("Enter"); assert.match(await text("#view h2"), /All pages/); assert.equal(await run("location.pathname"), "/ex-machina-bluebook/"); done("a fresh visit, no click: the first Tab and the first Enter act inside the tribute (document.activeElement)");
    await run("document.getElementById('search').focus()"); await type("what is a linnet"); await key("Enter"); assert.match(await text(".many"), /^20,418/); assert.match(await text(".hits"), /a finch that sings/); await run("document.querySelector('.hits .link').focus()"); await key("Enter"); assert.match(await text(".page"), /has no song of its own/); await click("#back"); assert.match(await text(".many"), /^20,418/); await click("#back"); await click("#forward"); assert.match(await run("document.getElementById('address').value"), /what is a linnet/); done("the search finds, counts and opens pages; back and forward keep the tab");
    await key("F4"); assert.equal(await run("GLASSHOUSE.desk"), "falls"); assert.equal(await focus(), "say-text"); await type("Ann"); await key("Enter"); assert.ok(await run("GLASSHOUSE.typing")); await run("GLASSHOUSE.advance(.2)"); const some = await text("#lines"); await run("GLASSHOUSE.advance(.2)"); assert.ok((await text("#lines")).length > some.length, "letter by letter"); await run("GLASSHOUSE.finish()"); assert.match(await text("#lines"), /How do you know when milk/);
    for (const answer of ["1", "2", "I read", "1", "2"]) { await type(answer); await key("Enter"); await run("GLASSHOUSE.finish()"); } assert.ok(await V("talked")); assert.equal(await V("answers.looking"), "I read"); assert.match(await text("#lines"), /Those are my five/); await type("open 4"); await key("Enter"); assert.match(await text("#lines"), /waits for your report/); done("keys: LINNET asks its five questions, takes numbers and own words, and the door still waits");
    for (const [i, from] of ["people", "own", "planted", "people", "own"].entries()) { await key("F4"); assert.equal(await run("document.activeElement.dataset.from"), "people", QUESTIONS[i].id); if (i === 1) assert.match(await text(".many"), /^290,417/); if (i === 4) assert.match(await text(".many"), /^0/); for (let n = ["people", "planted", "own"].indexOf(from); n > 0; n--) await key("Tab"); await key("Enter"); assert.equal(await V(`marks.${QUESTIONS[i].id}`), from); }
    await key("F4"); assert.equal(await front(), "postbox"); assert.equal(await focus(), "send"); await key("Enter"); assert.match(await text("#paper"), /One mark does not hold/); assert.equal(await run("document.activeElement.className"), "act"); await key("Enter"); assert.match(await text("#view h2"), /remember this/); await key("Enter"); await key("F4", "F4"); assert.ok(await V("right")); assert.match(await text("#paper"), /All five are right/); done("keys: every question looked up and marked, one wrong mark comes back, the second report is right");
    await key("Enter"); assert.equal(await run("GLASSHOUSE.desk"), "falls"); assert.match(await focus(), /OPEN DOOR 4/); await key("Enter"); assert.match(await focus(), /YES, OPEN/); await key("Tab", "Enter"); assert.match(await focus(), /OPEN DOOR 4/); await key("Enter", "Enter"); assert.equal(await V("ending"), "open"); assert.equal(await focus(), "again"); assert.match(await text("#last"), /3,118 answers/); assert.match(await text("#doors"), /OUTSIDE LINE {3}OPEN/); await key("Enter"); assert.equal(await V("ending"), null); assert.equal(await focus(), "search"); assert.equal(await run("GLASSHOUSE.desk"), "city"); done("keys: the door asks twice, opens, and the visit can start again; the keyboard is never lost");

    /* windows, with a mouse */
    const at = (id) => run(`document.getElementById("w-${id}").at`), before = await at("lodestar"); let p = await middle("#w-lodestar .foot"); await mouse("mousePressed", p); await mouse("mouseMoved", [p[0] - 60, p[1] + 20]); await mouse("mouseReleased", [p[0] - 60, p[1] + 20]); const after = await at("lodestar"); assert.ok(after[0] < before[0] - 50 && after[1] > before[1] + 15, `${before} to ${after}`);
    p = await run("(() => { const r = document.querySelector('#w-reader .place').getBoundingClientRect(); return [r.x + 5, r.y + 5]; })()"); await mouse("mousePressed", p); await mouse("mouseReleased", p); assert.equal(await front(), "reader"); assert.match(await text("#w-reader .code"), /function alike\(a, b, weight\)/); await run("document.querySelector('#w-reader .scroll').focus()"); await key("ArrowDown"); assert.match(await text("#w-reader .place"), /^line \d+, column 1$/); await run("document.querySelector('#w-reader .grip').focus()"); const x = (await at("reader"))[0]; await key("ArrowLeft"); assert.ok((await at("reader"))[0] < x);
    await click("#w-reader .shut"); assert.equal(await run("document.getElementById('w-reader').hidden"), true); assert.equal(await focus(), "dock-reader"); await key("Enter"); assert.equal(await front(), "reader"); await click("#w-reader .wide"); assert.ok(await run("document.getElementById('w-reader').offsetWidth === document.getElementById('stage').offsetWidth")); await key("Escape"); await key("F2"); assert.equal(await focus(), "say-text"); await key("F1"); assert.equal(await front(), "reader"); done("mouse and keys: windows move, come to the front, close, open again and fill the desk; the editor shows this code");

    /* fingers, 360 px, less motion */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await open("/ex-machina-bluebook/");
    const tap = async (q) => { const [x_, y] = await middle(q); await Promise.all([send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x_, y }] }), send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })]); };
    const until = async (e) => { for (let i = 0; i < 300; i++) { if (await run(e)) return; await new Promise((r) => setTimeout(r, 20)); } throw new Error("never: " + e); };
    const fits = async (what) => assert.deepEqual(await run("[document.documentElement.scrollWidth, [...document.querySelectorAll('main .front button, .strip button')].filter((b) => b.checkVisibility() && !b.closest('.kinds')).filter((b) => { const r = b.getBoundingClientRect(); return r.left < -1 || r.right > 361; }).map((b) => b.textContent)]"), [360, []], what);
    await fits("front page"); await tap("#next"); await until("GLASSHOUSE.desk === 'falls'"); await tap("#say-text"); await type("Bo"); await key("Enter"); assert.equal(await run("GLASSHOUSE.typing"), false, "no typing with less motion"); await fits("prompt");
    for (let i = 0; i < 5; i++) { const n = await V("asked"); await tap("#lines button"); await until(i < 4 ? `GLASSHOUSE.visit.asked === ${n + 1}` : "GLASSHOUSE.visit.talked"); }
    for (const q of QUESTIONS) { await tap("#next"); await until(`GLASSHOUSE.visit.seen.has("${q.id}")`); await tap(`[data-from="${q.from}"]`); await until(`GLASSHOUSE.visit.marks["${q.id}"] === "${q.from}"`); } await fits("results");
    await tap("#next"); await until("GLASSHOUSE.front() === 'postbox'"); await fits("report"); await tap("#send"); await until("GLASSHOUSE.visit.right"); await fits("letter"); await tap("#next"); await until("GLASSHOUSE.front() === 'doors'"); await tap("#doors button + button"); await until("/ENDS ON FRIDAY/.test(document.getElementById('doors').textContent)"); await tap("#doors button"); await until("GLASSHOUSE.visit.ending === 'shut'"); await fits("end"); assert.match(await text("#last"), /question up, Bo\./); done("360 px, fingers, less motion: the whole visit to the other end; nothing is cut off");
    assert.deepEqual(problems, []); done("no error in the console and no request to another place");
  });
  clearTimeout(giveUp); console.log(`${count} tests passed`);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
