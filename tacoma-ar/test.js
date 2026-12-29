"use strict";
/* node tacoma-ar/test.js
   First the recording, the rules and the figures, without a browser; then the page in one headless Chrome: a fresh
   visit to the end with real keys, and one with real touches at 360 px and less motion. The clock of the tribute is
   moved on by the test, so it waits for nothing. Needs Chrome. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const S = require("./story.js"), C = require("./core.js"), B = require("./body.js"), H = require("./house.js"), { Game } = C;
let count = 0; const test = (name, f) => { f(); count++; console.log("ok   " + name); };
const wait = (g, s) => { for (let i = Math.round(s * 20); i > 0; i--) g.tick(1 / 20); };
const play = (who, calm = false) => { const g = new Game({ calm }); g.sign("Ann"); g.recover(); wait(g, 7.1); assert.equal(g.stage, "play"); if (who) g.after(who); return g; };
const evening = (who) => { const g = play(who); wait(g, S.END + 1); assert.equal(g.mode, "end"); return g; };

/* ---------- the recording ---------- */
test("the evening: everybody is always in the house, in one place, and speaks in the room where the line says", () => {
  for (const id of S.IDS) for (let t = 0, p = C.person(id, 0); t <= S.END; t += .1) { const q = C.person(id, t); assert.ok(q.zone, `${id} at ${t.toFixed(1)}`); assert.ok(Math.hypot(q.x - p.x, q.y - p.y) < .2, `${id} jumps at ${t.toFixed(1)}`); p = q; }
  for (const l of S.LINES) for (const t of [l.from, l.to]) assert.equal(C.where(l.who, t).zone, l.room, `${l.id} at ${t}`);
  for (const a of S.LINES) { assert.ok(a.to - a.from >= a.text.split(" ").length / 5, `${a.id} can be read`); for (const b of S.LINES) if (a !== b && a.room === b.room) assert.ok(a.to <= b.from || b.to <= a.from, `${a.id} and ${b.id} at once in one room`); }
});
test("rooms really happen at the same time: voices overlap in different rooms, also when the lamp goes out", () => {
  let both = 0; for (let t = 0; t < S.END; t += .1) if (new Set(S.LINES.filter((l) => t >= l.from && t < l.to).map((l) => l.room)).size > 1) both += .1; assert.ok(both > 25, `${both.toFixed(1)} s`);
  const at = (id) => C.person(id, S.OUT).zone; assert.deepEqual(S.IDS.map(at), ["lamp", "workshop", "workshop", "workshop"]);
});
test("no single person tells it all: following one, once, is never enough for the report", () => {
  for (const id of S.IDS) { const g = evening(id), heard = S.LINES.filter((l) => g.whole(l)).length; assert.ok(heard > 12 && heard < S.LINES.length - 8, `${id}: ${heard}`); assert.ok(!(g.facts.has("lever") && g.facts.has("others")), id); assert.equal(g.facts.has("lever"), id === "bruna"); }
});

/* ---------- a visit ---------- */
test("going back and following somebody else solves it; the check says what is missing, and both ends are open", () => {
  const g = evening("bruna"); g.choose("who", "bruna"); g.choose("why", "birds"); assert.equal(g.report(), false); assert.equal(g.verdict, S.WRONG.others); assert.equal(g.finish("truth"), false);
  g.set("back"); wait(g, 2.2); g.set("pause"); assert.ok(g.t > 60 && g.t < 72, `${g.t}`); g.after("teo"); g.set("play"); wait(g, 25); assert.ok(g.facts.has("others")); assert.equal(g.report(), true);
  for (const how of ["truth", "fuse"]) { g.ending = null; assert.ok(g.finish(how)); assert.equal(S.ENDS[how].length, 2); }
});
test("every other answer gets its own reason, and a reason nobody has told cannot be given", () => {
  const g = evening("teo"); for (const [who] of S.WHO) if (who !== "bruna") { g.choose("who", who); g.choose("why", "fuse"); assert.equal(g.report(), false); assert.equal(g.verdict, S.WRONG[who]); } g.choose("who", "bruna"); g.report(); assert.equal(g.verdict, S.WRONG.reason); g.choose("why", "birds"); g.report(); assert.equal(g.verdict, S.WRONG.witness);
  const h = play(); assert.equal(h.choose("why", "boat"), false); assert.equal(h.report(), false);
});
test("a voice in another room is not heard, but the page can say where it is", () => { const g = play(); wait(g, 38); assert.equal(g.zone, "kitchen"); assert.equal(g.caption.id, "k9"); wait(g, 5); assert.ok(g.elsewhere.includes("workshop")); assert.ok(!g.whole(S.LINES.find((l) => l.id === "w1"))); });
test("the bar: 24 times as fast back and on, stops at both ends, plays again", () => {
  const g = play(); g.seek(60); g.set("back"); wait(g, 1); assert.ok(Math.abs(g.t - 36) < 1.5); wait(g, 3); assert.equal(g.t, 0); assert.equal(g.mode, "pause"); g.set("fwd"); wait(g, 6); assert.equal(g.mode, "end"); assert.equal(g.set("fwd"), false); assert.equal(g.act.id, "again"); g.do(); assert.equal(g.mode, "play"); assert.ok(g.t < 1); const n = Object.keys(play().heard).length; assert.equal(n, 0);
  const h = play(); h.set("pause"); const t = h.t; wait(h, 5); assert.equal(h.t, t); h.set("fwd"); wait(h, 6); assert.equal(Object.values(h.heard).filter((v) => v > .5).length, 0, "rushing past is not listening"); h.seek(-9); assert.equal(h.t, 0); h.seek(999); assert.equal(h.t, S.END);
});
test("desktops: only near their person and in their seconds; what is lost stays lost, letters too", () => {
  for (const id of S.IDS) { const d = S.DESKS[id], g = play(); g.t = d.from + 1; g.mode = "pause"; const p = C.person(id, g.t); assert.ok(!g.offered.some((q) => q.id === id) || Math.hypot(p.x - g.me.x, p.y - g.me.y) < 3.6); Object.assign(g.me, { x: p.x, y: p.y - 1, a: 0 }); g.open = true; assert.ok(g.offered.some((q) => q.id === id), id); g.me.a = Math.PI; assert.ok(!g.offered.some((q) => q.id === id), "not behind the back"); g.me.a = 0; g.seek(d.to + .1); assert.ok(!g.offered.some((q) => q.id === id)); assert.equal(d.files.length, 4); assert.equal(d.files.filter((f) => f.icon === "broken").length, 2); }
  for (const p of C.pieces("a #secret word# b", 3)) assert.ok(!/secret|word/.test(p.text)); assert.equal(C.pieces("a #secret word# b", 3).map((p) => p.text).join("").length, "a secret word b".length);
});
test("ways: from any place to any other, never through a wall or a table", () => {
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, any = () => { for (;;) { const x = -11 + rnd() * 21.4, y = -.6 + rnd() * 12.2; if (C.free(x, y)) return [x, y]; } };
  for (let i = 0; i < 60; i++) { const a = any(), b = any(), w = C.way(...a, ...b); assert.ok(w.length, `${a} to ${b}`); let [x, y] = a; for (const [u, v] of w) { const n = Math.ceil(Math.hypot(u - x, v - y) / .1); for (let k = 0; k <= n; k++) assert.ok(C.free(x + (u - x) * k / n, y + (v - y) * k / n)); x = u; y = v; } assert.ok(Math.hypot(x - b[0], y - b[1]) < .01); }
});
test("the map takes the visitor to every conversation, in time to hear it", () => { for (const k of S.TALKS) { const g = play(); assert.ok(g.visit(k)); wait(g, k.lines[0].to - g.t + .1); assert.ok(g.whole(k.lines[0]), k.id); } const g = evening("bruna"); assert.ok(g.missing && g.heardOf(g.missing) < .6); });
test("less motion: the traces come at once, and the visitor stands where they wanted to go", () => { const g = new Game({ calm: true }); g.sign(""); assert.equal(g.name, "Visitor"); g.recover(); wait(g, 1.4); assert.equal(g.stage, "play"); g.go(0, 3); assert.equal(g.path.length, 0); assert.ok(Math.hypot(g.me.x, g.me.y - 3) < .01); });

/* ---------- figures and house ---------- */
test("figures: whole numbers of closed tubes, on the floor, in every pose", () => {
  let tri = null; for (const id of S.IDS) for (let t = 0; t <= S.END; t += 7.3) { const m = B.make(S.PEOPLE[id], C.person(id, t), { t, talk: 1 }); assert.ok(m.verts.every(Number.isFinite)); tri ??= B.triangles(m.parts); assert.equal(B.triangles(m.parts).length, tri.length); let low = 9, high = 0; for (let i = 1; i < m.verts.length; i += 7) { low = Math.min(low, m.verts[i]); high = Math.max(high, m.verts[i]); } assert.ok(low > -.03 && low < .06, `${id} ${t}: ${low}`); assert.ok(high > 1.2 && high < 2, `${id} ${t}: ${high}`); }
  const edges = new Map(); for (let i = 0; i < tri.length; i++) { const a = tri[i], b = tri[i % 3 < 2 ? i + 1 : i - 2], k = Math.min(a, b) * 65536 + Math.max(a, b); edges.set(k, (edges.get(k) ?? 0) + 1); } assert.ok([...edges.values()].every((n) => n === 2), "closed");
});
test("house: every number is a number, and every room has its lamps", () => { const h = H.build(); assert.deepEqual(Object.keys(h.rooms), ["hall", "workshop", "kitchen", "lamp", "door"]); for (const k in h.rooms) assert.ok(h.rooms[k].length % 30 === 0 && h.rooms[k].every(Number.isFinite), k); for (const k in H.LIGHTS) assert.equal(H.LIGHTS[k].length, 6); });

/* ---------- what must not be here ---------- */
const FILES = ["index.html", "style.css", "story.js", "core.js", "body.js", "house.js", "view.js", "desk.js", "app.js"], read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), src = FILES.map(read).join("\n").replace(/docs\/tacoma-ar\.\w+/g, "");
test("nothing of the game in the interface, and no request to another place", () => {
  for (const n of ["tacoma", "\\bodin\\b", "venturis", "zenith", "fullbright", "gone home", "obsolescence", "amitjyoti", "\\bamy\\b", "ferrier", "st\\.? james", "sareh", "hasmadi", "natali", "kuroshenko", "\\bbert\\b", "roberta", "\\bclive\\b", "siddiqi", "andrew", "dagosh", "dagyab", "minny", "lunar", "transfer station", "biomedical", "cryogenics", "personnel", "oxygen", "status alert", "please sign in", "welcome aboard", "days ago", "crew record", "recoverable", "playing\"", "rewinding", "network specialist"]) assert.doesNotMatch(src, new RegExp(n, "i"), n);
  assert.doesNotMatch(src, /https?:\/\/|fetch\(|XMLHttp|import\(/); assert.ok(!read("style.css").includes("@import")); const faces = [...read("style.css").matchAll(/url\(([\w.-]+\.woff2)\)/g)].map((m) => m[1]); assert.equal(faces.length, 3); for (const f of faces) assert.ok(fs.existsSync(path.join(__dirname, f)), f); assert.match(read("index.html"), /id="sound" aria-pressed="false"/);
});

/* ---------- the page ---------- */
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"), done = (name) => { count++; console.log("ok   " + name); };
  const giveUp = setTimeout(() => { console.error("FAIL Chrome did not answer in 50 s"); process.emit("SIGTERM"); }, 50000); giveUp.unref();
  await withChrome(async ({ send, run, open, problems }) => {
    const CODES = { Enter: 13, Tab: 9, Escape: 27, " ": 32 }, down = (key) => send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode: CODES[key] ?? key.toUpperCase().charCodeAt(0), text: key === "Enter" ? "\r" : key.length === 1 ? key : undefined }), up = (key) => send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode: CODES[key] ?? key.toUpperCase().charCodeAt(0) }), key = async (...keys) => { for (const k of keys) { await down(k); await up(k); } };
    const go = (s) => run(`PETJADA.advance(${s})`), focus = () => run("document.activeElement.id"), G = (e) => run(`PETJADA.G.${e}`), text = (id) => run(`document.getElementById("${id}").textContent`), shown = (id) => run(`document.getElementById("${id}").checkVisibility()`);
    const until = async (what, e) => { for (let i = 0; i < 400; i++) { if (await run(e)) return; await new Promise((r) => setTimeout(r, 20)); } throw new Error("never: " + what); };
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.PETJADA_HOLD = true;" }); await send("Emulation.setDeviceMetricsOverride", { width: 640, height: 480, deviceScaleFactor: 1, mobile: false });

    /* keys, from a fresh visit, with no click before */
    await open("/tacoma-ar/"); assert.equal(await focus(), "name"); assert.ok(await run("document.querySelector('main').contains(document.activeElement)"));
    await key("Tab"); assert.equal(await focus(), "enter", "the first Tab stays in the tribute"); assert.ok(await run("document.querySelector('main').contains(document.activeElement)")); await key("Enter"); assert.equal(await G("stage"), "found"); assert.equal(await focus(), "world"); assert.equal(await run("location.pathname"), "/tacoma-ar/"); done("a fresh visit, no click: the first Tab and the first Enter act inside the tribute (document.activeElement)");
    await go(3); assert.match(await text("news"), /WHO TURNED IT OFF, AND WHY\?/); await key("Enter"); assert.equal(await G("stage"), "recovering"); await go(3); assert.match(await text("found"), /brought back/); await go(4.2); assert.equal(await G("stage"), "play"); await go(1.5); assert.match(await text("caption-text"), /Forty-one thrushes/); assert.equal(await text("p-mode"), "Running");
    await until("a picture with more than 60 colours", "(() => { PETJADA.draw(); const c = document.getElementById('world'), g = c.getContext('webgl'), d = new Uint8Array(c.width * 4), s = new Set(); for (const y of [.3, .5, .7]) { g.readPixels(0, Math.round(c.height * y), c.width, 1, g.RGBA, g.UNSIGNED_BYTE, d); for (let i = 0; i < d.length; i += 4) s.add(d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3); } return s.size > 60; })()");   // a busy machine can lose the picture once; it has to come back
    await key("1"); assert.equal(await run("document.getElementById('f-bruna').getAttribute('aria-pressed')"), "true"); await go(32); assert.equal(await G("zone"), "hall"); await go(1.5); assert.equal(await text("act-text"), "Open Bruna's desktop"); await key("Enter"); assert.equal(await focus(), "icon-0"); await key("Enter"); assert.match(await run("document.querySelector('.paper').textContent"), /Faults of the machine do not count/); await key("Escape"); assert.equal(await focus(), "world"); assert.equal(await shown("desk"), false); done("keys: the traces come back, one person is followed out of the room, and her desktop opens and closes");
    await key(" "); assert.equal(await text("p-mode"), "Held"); const t0 = await G("t"); await go(2); assert.equal(await G("t"), t0); await key(" "); await go(90); assert.equal(await G("mode"), "end"); assert.ok(await G("facts.has('lever')")); await key("c"); assert.equal(await focus(), "icon-2"); await run("document.getElementById('icon-3').focus()"); await key("Enter"); for (const id of ["who-bruna", "why-birds", "send"]) { await run(`document.getElementById("${id}").focus()`); await key("Enter"); } assert.match(await run("document.querySelector('.verdict').textContent"), /where the other three were/); await key("Escape");
    await down("q"); assert.equal(await text("p-mode"), "Going back"); await go(2); await up("q"); assert.equal(await text("p-mode"), "Held"); assert.ok(await G("t") < 76); await key("2", " "); await go(26); assert.ok(await G("facts.has('others')")); await key("c"); await run("document.getElementById('icon-3').focus()"); await key("Enter"); await run("document.getElementById('send').focus()"); await key("Enter"); assert.equal(await focus(), "write-truth"); await key("Enter"); assert.match(await run("document.querySelector('.end').textContent"), /THE KEEPER\. FOR THE BIRDS/); assert.equal(await focus(), "again"); await key("Enter"); assert.equal(await G("stage"), "sign"); assert.equal(await focus(), "name"); done("keys: hold, go back, follow another person, write the report, and begin again");

    /* fingers, 360 px, less motion */
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await open("/tacoma-ar/");
    const at = (id) => run(`(() => { const e = document.getElementById("${id}"); e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`), touch = (type, p) => send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] }), tap = async (id) => { const p = await at(id); await Promise.all([touch("touchStart", p), touch("touchEnd")]); /* both at once: on a busy machine a pause would make it a long press */ }, fits = async (what) => assert.deepEqual(await run("[document.documentElement.scrollWidth, [...document.querySelectorAll('main button')].filter((b) => b.checkVisibility()).filter((b) => { const r = b.getBoundingClientRect(); return r.left < -1 || r.right > 361 || r.width < 24 || r.height < 24; }).map((b) => b.id)]"), [360, []], what);
    await fits("sign"); await tap("enter"); await until("signed", "PETJADA.G.stage === 'found'"); await tap("act"); await until("recovering", "PETJADA.G.stage === 'recovering'"); await go(1.4); assert.equal(await G("stage"), "play"); await fits("play"); await tap("f-jon"); await until("follow", "PETJADA.G.follow?.who === 'jon'"); await go(37); assert.equal(await text("act-text"), "Open Jon's desktop"); await tap("act"); await until("desk", "PETJADA.G.desk === 'jon'"); await tap("icon-0"); await until("file", "!!document.querySelector('.paper')"); await fits("desktop"); await tap("fold"); await until("closed", "!PETJADA.G.desk");
    await touch("touchStart", await at("b-back")); await until("back", "PETJADA.G.mode === 'back'"); await go(.5); await touch("touchEnd"); await until("held", "PETJADA.G.mode === 'pause'"); const a0 = await G("me.a"); await touch("touchStart", [180, 330]); await touch("touchMove", [230, 335]); await touch("touchMove", [280, 335]); await touch("touchEnd"); assert.notEqual(await G("me.a"), a0, "a finger looks around"); await tap("mine"); await until("own", "!!PETJADA.G.own"); await fits("map"); await tap("icon-3"); await until("report", "PETJADA.G.own === 'report'"); await fits("report"); done("360 px, fingers, less motion: sign, traces, follow, desktop, go back, look, report; nothing is cut off");
    assert.deepEqual(problems, []); done("no error in the console and no request to another place");
  });
  clearTimeout(giveUp); console.log(`${count} tests passed`);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
