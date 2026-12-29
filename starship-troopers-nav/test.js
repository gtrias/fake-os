"use strict";
/* node starship-troopers-nav/test.js: the sky against known events, the rules of a voyage, the protected names, and then the
   page itself in headless Chrome with real keys and touches: the first focus, a whole voyage, calm motion, 360 px. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const SKY = require("./sky.js"), VOYAGE = require("./voyage.js");
const DAY = SKY.DAY, IDS = Object.keys(VOYAGE.PORTS), DATES = [Date.UTC(1969, 6, 20), Date.UTC(2003, 7, 27), Date.UTC(2026, 11, 29), Date.UTC(2044, 1, 29)];
const at = (id, ms) => SKY.where(SKY.planet(id), ms);
let count = 0;
const test = async (name, f) => { try { await f(); } catch (e) { console.log("FAIL " + name); throw e; } count++; console.log("ok   " + name); };

(async () => {
  await test("the planets are where they were: the meeting of Jupiter and Saturn in 2020, Mars at its nearest in 2003", () => {
    const seen = (id) => { const ms = Date.UTC(2020, 11, 21, 18), p = at(id, ms), e = at("earth", ms); return Math.atan2(p.y - e.y, p.x - e.x) * 180 / Math.PI; };
    assert.ok(Math.abs(seen("jupiter") - seen("saturn")) < .25);
    const apart = (ms) => { const m = at("mars", ms), e = at("earth", ms); return Math.hypot(m.x - e.x, m.y - e.y, m.z - e.z); };
    assert.ok(Math.abs(apart(Date.UTC(2003, 7, 27, 10)) - .3727) < .001);
    assert.ok(apart(Date.UTC(2003, 7, 27)) < apart(Date.UTC(2003, 7, 7)) && apart(Date.UTC(2003, 7, 27)) < apart(Date.UTC(2003, 8, 16)));
  });
  const plans = DATES.flatMap((ms) => IDS.map((id) => { const list = SKY.courses(id, ms); return { id, ms, list, ask: VOYAGE.ask(id, list) }; }));
  await test("every course starts at the Earth and ends where the planet will be, and none grazes the Sun", () => {
    for (const { id, ms, list } of plans) {
      assert.equal(list.length, 3, `${id}: three ways`); assert.equal(list.filter((c) => c.best).length, 1);
      for (const c of list) {
        const a = c.line[0], b = c.line.at(-1), e = at("earth", ms), p = at(id, c.end);
        assert.ok(Math.hypot(a.x - e.x, a.y - e.y) < 1e-6 && Math.hypot(b.x - p.x, b.y - p.y) < .001, `${id} ${c.key} ${new Date(ms).toISOString()}`);
        assert.ok(c.near >= .19 && c.fuel >= 0 && c.fuel < 1);
        if (c.stop) assert.ok(c.line.some((q) => { const s = at(c.stop.id, ms + q.day * DAY); return Math.hypot(q.x - s.x, q.y - s.y) < .001; }), "it passes its stop");
      }
    }
  });
  await test("one course of the three gives the port what it asks, and a clean turn does not spoil it", () => {
    for (const { id, list, ask } of plans) {
      assert.deepEqual(list.filter((c) => c.days <= ask.days && c.fuel * 100 >= ask.fuel).map((c) => c.key), [ask.course.key], id);
      const end = VOYAGE.settle({ course: ask.course, ask, burn: VOYAGE.burn({ off: 15 }, -3.3, 60), flat: 85 });
      assert.ok(end.soon && end.down === 6, id);
    }
  });
  await test("the rock: the side away from it is shorter, waiting makes it dearer, and there is one way to be late", () => {
    for (let s = 0; s < 60; s++) {
      const k = VOYAGE.rock(s), away = -Math.sign(k.off), need = (side, left) => { for (let a = 0; a <= 12; a += .1) if (Math.abs(VOYAGE.pass(k, side * a, left)) >= VOYAGE.SAFE) return a; return 99; };
      assert.ok(Math.abs(k.off) < VOYAGE.SAFE); assert.ok(need(away, 60) < need(-away, 60)); assert.ok(need(away, 60) < VOYAGE.LIMIT); assert.ok(need(away, 30) > need(away, 60));
      assert.equal(VOYAGE.burn(k, away * (need(away, 60) + .1), 60).kind, "clean"); assert.equal(VOYAGE.burn(k, 0, 60).kind, "close"); assert.equal(VOYAGE.burn(k, away * 9, 60).kind, "far"); assert.equal(VOYAGE.burn(k, away * 9, 0).kind, "late");
    }
  });
  await test("every ground has level places, and a slope costs parcels", () => {
    for (let s = 0; s < 80; s++) { const g = VOYAGE.ground(s * 977), f = []; for (let j = 0; j < VOYAGE.ROWS; j++) for (let i = 0; i < VOYAGE.COLS; i++) f.push(g.flat(i, j)); assert.ok(f.filter((v) => v >= 80).length >= 6); assert.ok(Math.min(...f) < 40); }
    assert.deepEqual([80, 79, 60, 59].map(VOYAGE.landing), [0, 1, 1, 2]);
  });
  await test("nothing protected is in the tribute", () => {
    const text = ["index.html", "app.js", "voyage.js", "sky.js", "paint.js", "style.css"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll("../docs/starship-troopers-nav.html", "").toLowerCase();
    for (const w of ["starship", "trooper", "rodger", "federa", "fednet", "infantry", "klendathu", "planet p\"", "scylla", "charybdis", "buenos aires", "ibanez", "ibañez", "rico", "rasczak", "starnav", "at&t", "bull run", "dauntless", "mannheim", "yamamoto", "designating", "local preset", "collision alarm", "deployment stat", "warp", "star drive", "course plotted", "course analysis", "optimal", "matrix check", "site assessment", "want to know more", "join up", "citizen", "enlist", "bug"]) assert.ok(!text.includes(w), w);
  });

  /* ---------- the page ---------- */
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), WAIT = 15;
  /* A call that Chrome does not answer ends the test, with the name of the call. */
  const answered = async (what, call) => {
    let timer; const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`Chrome gave no answer in ${WAIT} s to ${what}`)), WAIT * 1000); });
    try { return await Promise.race([call(), late]); } finally { clearTimeout(timer); }
  };
  const start = setTimeout(() => { throw new Error("Chrome started, but gave no answer to its first calls (/json, WebSocket, Page.enable, Runtime.enable, Log.enable, Network.enable)"); }, 30000);
  await withChrome(async (chrome) => {
    clearTimeout(start); const { origin, problems } = chrome;
    const send = (method, params) => answered(`${method} ${JSON.stringify(params)}`, () => chrome.send(method, params)), run = (code) => answered("Runtime.evaluate " + code.slice(0, 160), () => chrome.run(code));
    /* The page waits for its next frame and does not get it: only go() moves the clock, and Chrome does not draw 60 pictures a second. And no check looks
       at the page as a picture, so Chrome paints none: it skips a root that lets everything through. Keys, touches, focus, checkVisibility() and what is
       in a canvas are the same. */
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "requestAnimationFrame = (f) => { window.nextFrame = f; return 1; }; { const s = new CSSStyleSheet(); s.replaceSync(':root { opacity: 0; }'); document.adoptedStyleSheets = [s]; }" });
    /* The page before is still there for a moment, and complete: it is marked, and the new one has no mark. A question between the two may get no answer, so it is asked again. */
    const open = async (path) => {
      await run("window.before = true"); await send("Page.navigate", { url: origin + path }); let seen; const end = Date.now() + WAIT * 1000;
      while (Date.now() < end) { seen = await Promise.race([chrome.run("window.before ? 'the page before' : window.RECKONING ? document.readyState : 'no RECKONING'"), sleep(1000).then(() => "no answer")]).catch((e) => e.message.split("\n")[0]); if (seen === "complete") return; await sleep(20); }
      throw new Error(`${path} did not load in ${WAIT} s, last seen: ${seen}`);
    };
    const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, F1: 112, F2: 113, F3: 114, F4: 115, F5: 116, F6: 117, " ": 32 };
    const key = (k, modifiers = 0) => Promise.all(["keyDown", "keyUp"].map((type) => send("Input.dispatchKeyEvent", { type, key: k, code: k === " " ? "Space" : k.length === 1 ? "Key" + k.toUpperCase() : k, modifiers, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0), text: type === "keyUp" ? undefined : k === "Enter" ? "\r" : k.length === 1 ? k : undefined })));
    const touch = async (x, y) => { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    /* the click comes a little after the finger has left */
    const tap = async (sel) => { const [x, y] = await run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); window.clicked = new Promise((yes) => addEventListener("click", () => yes(true), { once: true, capture: true })); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); await touch(x, y); assert.ok(await run("Promise.race([clicked, new Promise((no) => setTimeout(no, 5000, false))])"), `the touch on ${sel} made no click`); };
    const fresh = async (width, calm = false) => {
      await send("Emulation.setFocusEmulationEnabled", { enabled: true });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height: width < 640 ? 740 : 900, deviceScaleFactor: 1, mobile: width < 640 }); await send("Emulation.setTouchEmulationEnabled", { enabled: width < 640 });
      await send("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage" }); await open("/starship-troopers-nav/"); await run("RECKONING.hold()");
    };
    const on = () => run("document.activeElement.id"), inside = () => run("document.getElementById('stage').contains(document.activeElement) && !document.activeElement.closest('.site-bar')");
    const go = (s, dt = .1) => run(`RECKONING.advance(${s}, ${dt})`), phase = (s) => run(`RECKONING.S.${s}.phase`), S = (x) => run(`RECKONING.S.${x}`);
    /* the level cell nearest to the mark, in keys */
    const wayDown = () => run(`(() => { const l = RECKONING.S.land; let best = null; for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) if (l.ground.flat(i, j) >= 80) { const d = Math.abs(i - l.i) + Math.abs(j - l.j); if (!best || d < best.d) best = { d, x: i - l.i, y: j - l.j }; } return best; })()`);

    await test("a fresh visit, keys only: the first Enter and the first Tab act inside the tribute (document.activeElement)", async () => {
      await fresh(1280);
      assert.equal(await on(), "k-plot"); await key("Enter");
      assert.equal(await phase("plot"), "draw", "the first Enter draws a course"); assert.equal(await run("location.pathname"), "/starship-troopers-nav/"); assert.ok(await inside());
      await fresh(1280); await key("Tab");
      assert.ok(await inside(), "the first Tab stays inside"); assert.equal(await run("document.activeElement.dataset.do"), "sweep");
      await key("Enter"); assert.equal(await phase("plot"), "sweep"); assert.ok(await inside());
      await run("RECKONING.go('plot')"); assert.equal(await on(), "k-plot"); await key("Tab", 8); assert.ok(await run("document.activeElement.matches('.tab')"), "Shift+Tab goes to the tabs of the boat, and from there to the bar");
    });

    await test("the clock of the page runs by itself, frame after frame", async () => {
      assert.ok(await run("(() => { RECKONING.hold(false); const t = RECKONING.S.t; for (const ms of [0, 40, 80]) { const f = nextFrame; nextFrame = null; f(ms); } return RECKONING.S.t > t && !!nextFrame; })()"));
    });

    await test("a whole voyage by keyboard, from the choice of a planet to the news", async () => {
      await fresh(1280); await go(3.3);
      assert.equal(await phase("plot"), "hold"); assert.equal(await S("id"), "jupiter");
      const day = await S("date"); await key("ArrowUp"); assert.ok(await S("date") > day + 27 * DAY); await key("ArrowLeft"); assert.equal(await S("id"), "mars"); await key("5"); assert.equal(await S("id"), "saturn"); await key("ArrowLeft"); assert.equal(await S("id"), "jupiter");
      await key("Enter"); await go(2); assert.equal(await run("document.getElementById('plot-sign').hidden"), true); await go(1.3);
      assert.equal(await phase("plot"), "done"); assert.equal(await run("document.getElementById('plot-sign').hidden"), false); assert.equal(await run("document.querySelectorAll('#plot-facts li').length"), 10);
      await key("Enter"); assert.equal(await S("screen"), "weigh"); assert.equal(await phase("weigh"), "find"); await go(3.8);
      assert.equal(await phase("weigh"), "scales"); assert.equal(await on(), "k-close"); await key("Enter"); assert.equal(await on(), "k-take");
      for (let i = 0; i < 3 && !await run("RECKONING.S.pick === RECKONING.S.ask.course"); i++) await key("ArrowRight");
      assert.match(await run("document.getElementById('say').textContent"), /gives the port what it asks/);
      await key("Enter"); assert.equal(await phase("weigh"), "wind"); assert.equal(await on(), "k-go"); await key("Enter"); await go(3.8);
      assert.equal(await S("screen"), "rock"); assert.equal(await on(), "k-burn");
      const off = await run("RECKONING.S.rock.rock.off"); await key("c"); const left = await S("rock.left"); await go(2); assert.equal(await S("rock.left"), left, "the clock can stop");
      for (let i = 0; i < 20; i++) await key(off > 0 ? "ArrowLeft" : "ArrowRight");
      await key("Enter"); assert.equal(await S("voyage.burn.kind"), "clean"); await go(3.6); assert.equal(await on(), "k-on"); await key("Enter");
      assert.equal(await S("screen"), "land"); assert.equal(await on(), "k-land"); const way = await wayDown();
      for (let i = 0; i < Math.abs(way.x); i++) await key(way.x > 0 ? "ArrowRight" : "ArrowLeft"); for (let i = 0; i < Math.abs(way.y); i++) await key(way.y > 0 ? "ArrowDown" : "ArrowUp");
      await key("Enter"); await go(6.5); assert.equal(await run("document.getElementById('stat').textContent"), "ALL SIX ARE DOWN"); await key("Enter");
      assert.equal(await S("screen"), "news"); assert.match(await run("document.getElementById('news-text').textContent"), /on time.*nothing broken/); assert.equal(await run("document.querySelectorAll('#stamps .done').length"), 1);
      await key("Enter"); assert.equal(await S("screen"), "plot"); assert.equal(await phase("plot"), "sweep"); assert.ok(await inside());
    });

    await test("every screen opens out of turn, and focus lands on its main control", async () => {
      await fresh(1280);
      for (const [f, s, id] of [["F3", "rock", "k-burn"], ["F4", "land", "k-land"], ["F5", "news", "k-more"], ["F6", "school", "k-desk"], ["F2", "weigh", "k-skip"], ["F1", "plot", "k-plot"]]) { await key(f); assert.equal(await S("screen"), s); assert.equal(await on(), id); assert.equal(await run("document.querySelectorAll('.scr:not([hidden])').length"), 1); }
      await key("F3"); await go(61, .5); assert.equal(await S("voyage.burn.kind"), "late", "without a burn the boat jumps aside by itself");
    });

    await test("the drive never flashes more than three times a second", async () => {
      await run("RECKONING.go('weigh'); RECKONING.act('skip'); RECKONING.act('close'); RECKONING.act('take'); RECKONING.act('go');");
      const light = await run(`(() => { const c = document.getElementById("well"), out = []; for (let i = 0; i < 105; i++) { RECKONING.advance(1 / 30, 1 / 30); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let p = 0; p < d.length; p += 4004) { const [r, g, b] = [d[p], d[p + 1], d[p + 2]].map((v) => (v / 255) ** 2.2); s += .2126 * r + .7152 * g + .0722 * b; n++; } out.push(s / n); } return out; })()`);
      let turns = [], dir = 0, ref = light[0]; light.forEach((v, i) => { if (Math.abs(v - ref) >= .1) { const d = Math.sign(v - ref); if (d !== dir) { turns.push(i); dir = d; } ref = v; } else if (dir > 0 ? v > ref : v < ref) ref = v; });
      for (const t of turns) assert.ok(turns.filter((u) => u >= t && u < t + 30).length <= 6, "two changes make a flash");
    });

    await test("calm motion: no sweep, no blinking, no flashes, and the voyage still goes on", async () => {
      await fresh(1280, true); assert.equal(await phase("plot"), "hold"); await key("Enter"); await go(.1); assert.equal(await phase("plot"), "done");
      await key("Enter"); assert.equal(await phase("weigh"), "scales"); await key("Enter"); await key("Enter"); await key("Enter"); assert.equal(await S("screen"), "rock");
      const seen = await run("(() => { const a = new Set(); for (let i = 0; i < 40; i++) { RECKONING.advance(.05, .05); a.add(document.getElementById('alarm').className); } return a.size; })()"); assert.equal(seen, 1);
    });

    await test("by touch at 360 px: a planet, a course, a turn on the scope and the ground, with nothing out of the window", async () => {
      await fresh(360); await go(3.3); await tap('[data-do="next"]'); assert.equal(await S("id"), "saturn"); await tap("#k-plot"); await go(3.4); await tap("#k-plot"); await tap("#k-skip"); await tap("#k-close");
      await tap('[data-pick="B"]'); assert.equal(await S("pick.key"), "B"); await tap("#k-take"); await tap("#k-go"); await go(3.8); assert.equal(await S("screen"), "rock");
      await tap('[data-do="left1"]'); assert.equal(await S("rock.turn"), -1); await tap("#k-burn"); await go(3.6); await tap("#k-on");
      const before = await run("RECKONING.S.land.i + ',' + RECKONING.S.land.j"); const [x, y] = await run("(() => { const e = document.getElementById('relief'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width * .2, r.y + r.height * .8]; })()");
      await touch(x, y); assert.notEqual(await run("RECKONING.S.land.i + ',' + RECKONING.S.land.j"), before);
      await tap("#k-land"); await go(6.5); await tap("#k-news"); assert.equal(await S("screen"), "news");
      for (const s of ["plot", "weigh", "rock", "land", "news", "school"]) { await run(`RECKONING.go('${s}')`); assert.ok(await run("document.documentElement.scrollWidth <= innerWidth"), `${s}: sideways scroll`); const small = await run("[...document.querySelectorAll('.scr:not([hidden]) button')].filter((b) => b.checkVisibility() && b.getBoundingClientRect().height < 40).map((b) => b.textContent)"); assert.deepEqual(small, [], `${s}: keys big enough for a finger`); }
    });
    assert.deepEqual(problems, [], "the console and the network are quiet");
  });
  console.log(`${count} tests passed`);
})().catch((e) => { console.error(e); process.exit(1); });
