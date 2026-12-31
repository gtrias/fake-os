/* Captures and real visits in headless Chrome:  node cuff-links/capture.js <out-dir> [state … | visit]
   States are the ones of STATES. Fails on a console error or a request to another host. */
"use strict";
const fs = require("node:fs"), path = require("node:path");

const PACK = "for (const id of ['glass','slates','letters','rope']) TRIP.put(C.S.load, id, 'back'); TRIP.arrange(C.S.load); C.S.chosen = 'glass';";
const STATES = {
  map: ["C.take(1);" + PACK + "C.S.phase = 'packed'; C.go('map');", [1920, 1080]],
  errands: ["C.go('errands');", [1920, 1080]],
  menu: ["C.take(1);" + PACK + "C.S.phase = 'packed'; C.go('map'); C.go('menu');", [1920, 1080]],
  load: ["C.take(2); for (const id of ['screw','sugar','wax','hive','ladder']) TRIP.put(C.S.load, id, 'back'); TRIP.arrange(C.S.load); C.S.chosen = 'sugar'; C.render(true);", [1920, 1080]],
  draw: ["C.take(1);" + PACK + "C.S.phase = 'packed'; C.go('draw'); C.point([2010,1100]); C.point([2060,1190]); C.glide({x:2110,y:1290});", [1920, 1080]],
  walk: ["C.take(1);" + PACK + "C.S.phase = 'packed'; C.follow(); C.setOff(); while (C.S.trip.i < 24) { if (C.S.trip.event) TRIP.answer(C.S.trip, TRIP.options(C.S.trip, C.S.trip.event)[1].id); TRIP.walk(C.S.trip, 9); } C.S.still = true; C.S.goal = null; Object.assign(C.S.view, { x: C.S.trip.pos[0], y: C.S.trip.pos[1], zoom: 1.15, tilt: .75, turn: 2.45 }); C.render(true);", [1920, 1080]],
  event: ["C.take(1);" + PACK + "C.S.phase = 'packed'; C.follow(); C.setOff(); for (let i = 0; i < 900 && C.S.trip.event?.kind !== 'ford'; i++) { if (C.S.trip.event) TRIP.answer(C.S.trip, TRIP.options(C.S.trip, C.S.trip.event)[1].id); TRIP.walk(C.S.trip, 9); } C.S.goal = null; Object.assign(C.S.view, { x: C.S.trip.pos[0], y: C.S.trip.pos[1], zoom: 1.15, tilt: .75, turn: 2.45 }); C.render(true);", [1920, 1080]],
  desk: ["END(); C.go('desk');", [1920, 1080]],
  report0: ["END(); C.handOver(); C.S.shown = 0; C.render(true);", [1920, 1080]],
  report: ["END(); C.handOver(); C.S.shown = 99; C.render(true);", [1920, 1080]],
  record: ["END(); C.handOver(); C.S.phase = 'reported'; C.go('record');", [1920, 1080]],
  system: ["C.go('system');", [1920, 1080]],
};
const END = "const END = () => { C.take(1); " + PACK + " C.S.phase = 'packed'; C.follow(); C.setOff(); while (!C.S.trip.done) { if (C.S.trip.event) { const o = TRIP.options(C.S.trip, C.S.trip.event).filter((x) => !x.tool); TRIP.answer(C.S.trip, o[o.length > 2 ? 2 : 0].id); } TRIP.walk(C.S.trip, 9); } C.S.phase = 'arrived'; };";

async function main() {
  const [out, ...wanted] = process.argv.slice(2);
  if (!out) { console.error("usage: node cuff-links/capture.js <out-dir> [state … | visit]"); process.exit(2); }
  fs.mkdirSync(out, { recursive: true });
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  await withChrome(async ({ send, run, open, problems }) => {
    const shoot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(r.data, "base64")); console.log(name); };
    const page = async (w, h, { touch = false, reduce = false } = {}) => {
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
      await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setFocusEmulationEnabled", { enabled: true });
      await open("/cuff-links/");
      for (let i = 0; i < 100 && !await run("!!window.FOOTPATH?.S.ready"); i++) await sleep(60);
      await sleep(300);
    };
    let bad = 0; const want = (ok, what, seen) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : " " + JSON.stringify(seen)}`); if (!ok) bad++; };
    const key = async (k, n = 1) => { const code = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Backspace: 8 }[k] || k.toUpperCase().charCodeAt(0), text = k === "Enter" ? "\r" : k.length === 1 ? k : undefined; for (let i = 0; i < n; i++) { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, windowsVirtualKeyCode: code, text }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, windowsVirtualKeyCode: code }); await sleep(50); } };
    const centre = (sel) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, hit = document.elementFromPoint(x, y); return [x, y, r.width, r.height, hit === e || e.contains(hit)]; })()`);
    const at = async (x, y, touch) => { if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x, y }); await sleep(120); };
    const press = async (k, touch) => { const c = await centre(`[data-key="${k}"]`); if (!c || !c[4]) { want(false, `${k} can be pressed`, c); return; } if (touch && c[3] < 40) want(false, `${k} is big enough`, c); await at(c[0], c[1], touch); };
    const S = (e) => run(`(() => { const S = FOOTPATH.S; return ${e}; })()`);
    const until = async (e, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(80)) if (await S(e)) return true; return false; };

    if (!wanted.includes("visit")) for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [script, [w, h]] = STATES[name];
      await page(w, h + 45);
      await run(`{ const C = FOOTPATH; ${END} ${script} }`); await sleep(name === "report0" ? 60 : 1500);
      const r = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 45, width: w, height: h, scale: 1 } });
      fs.writeFileSync(path.join(out, `cap_${name}.png`), Buffer.from(r.data, "base64")); console.log(name);
    } else {
      /* A first visit by keyboard only: the first Tab and the first Enter must act inside the tribute. */
      await page(1440, 900); await shoot("visit_1440");
      const focus = () => run("[document.activeElement.dataset.key ?? null, !!document.activeElement.closest('#stage'), !!document.activeElement.closest('.site-bar')]");
      want((await focus()).join() === "next,true,false", "a fresh page has the focus on the first action", await focus());
      await key("Tab"); want((await focus())[1] && !(await focus())[2], "the first Tab stays in the tribute", await focus());
      await page(1440, 900); await key("Enter"); want(await S("S.screen") === "errands", "the first Enter opens the errands", await S("S.screen"));
      await key("Enter"); want(await S("S.screen") === "load" && await S("S.errand") === 1, "Enter takes the first errand");
      await key("Enter"); await key("Enter"); want(await S("S.screen") === "draw", "Enter loads what is asked, Enter goes on to the map", await S("S.screen"));
      await key("o"); want(await S("S.points.length") > 5, "O follows the old trail"); await sleep(900); await shoot("visit_route");
      await key("Enter"); want(await S("S.screen") === "walk", "Enter sets off");
      const t0 = Date.now(); let asked = 0;
      while (await S("S.screen") === "walk" && Date.now() - t0 < 120000) { if (await until("S.trip?.event || S.screen !== 'walk'") && await S("S.screen === 'walk' && !!S.trip.event")) { asked++; if (asked === 2) await shoot("visit_event"); await key("Enter"); } }
      want(asked >= 2, "the walk asks for decisions", asked); want(await S("S.screen") === "desk", "one arrives", await S("S.screen")); console.log(`     the walk took ${((Date.now() - t0) / 1000).toFixed(0)} s on the screen`);
      await key("Enter"); await until("S.shown >= S.report.rows.length + 2"); await sleep(600); await shoot("visit_report"); want(await S("S.stones") > 0, "the cairn has stones");
      await key("Enter"); want(await S("S.screen") === "record", "then the record"); await shoot("visit_record"); await key("Enter"); want(await S("S.screen === 'map' && S.done.length === 1"), "and home, ready for the next one");
      /* By mouse, with a route drawn by hand; then by touch, 360 px, with less motion. */
      for (const [w, hh, touch, reduce] of [[1440, 900, false, false], [360, 740, true, true]]) {
        const tag = `${w} px${touch ? ", touch, less motion" : ", mouse"}: `; await page(w, hh, { touch, reduce }); await shoot(`page_${w}`);
        want(await run("document.documentElement.scrollWidth") <= w, tag + "no sideways scroll", await run("document.documentElement.scrollWidth"));
        await press("next", touch); await press("errand-1", touch); await press("take", touch); if (touch) await shoot("page_360_load"); await press("ask", touch); await press("thing-letters", touch); await press("thing-letters", touch); want(await S("!S.load.shelf.includes('letters')"), tag + "a thing goes up on the back"); await press("confirm", touch);
        want(await run("document.documentElement.scrollWidth") <= w, tag + "no sideways scroll while drawing", await run("document.documentElement.scrollWidth"));
        for (let i = 0; i < 12 && !await S("S.points.length > 1 && S.points.at(-1)[0] === 2320"); i++) {
          await sleep(reduce ? 60 : 900);
          const p = await run(`(() => { const C = FOOTPATH, S = C.S, g = document.getElementById("ground"); g.scrollIntoView({ block: "center" }); const b = g.getBoundingClientRect(), [sx, sy] = C.sight(), k = b.width > 900 ? b.width / 1920 : .62, last = S.points.at(-1), d = [2320 - last[0], 1500 - last[1]], n = Math.hypot(...d), m = Math.min(n, touch = 95), v = { ...S.view, zoom: S.view.zoom * k, sx, sy }, q = RELIEF.project(S.relief, v, last[0] + d[0] / n * m, last[1] + d[1] / n * m); return [b.x + q[0], b.y + q[1]]; })()`.replace("touch = 95", "95"));
          const before = await S("S.points.length"); await at(p[0], p[1], touch); if (await S("S.points.length") === before) want(false, tag + "a click on the ground sets a point", p);
        }
        want(await S("S.points.at(-1)[0]") === 2320, tag + "the route reaches the house", await S("S.points")); await sleep(reduce ? 100 : 700); await shoot(`page_${w}_draw`);
        await press("undo", touch); await press("aim", touch); await sleep(reduce ? 60 : 900); await press("point", touch); await press("setoff", touch); want(await S("S.screen") === "walk", tag + "and one sets off", await S("S.screen"));
        for (let i = 0; i < 40 && await S("S.screen") === "walk"; i++) if (await until("S.trip?.event || S.screen !== 'walk'") && await S("S.screen === 'walk' && !!S.trip.event")) { if (i === 1) await shoot(`page_${w}_event`); await press(await run("!!document.querySelector('[data-key=\"answer-1\"]:not([disabled])')") ? "answer-1" : "answer-0", touch); }
        await press("hand", touch); await shoot(`page_${w}_report`); if (await S("S.shown < S.report.rows.length + 2")) await press("next", touch); await press("next", touch); want(await S("S.screen") === "record", tag + "and the record opens", await S("S.screen")); await shoot(`page_${w}_record`); await press("home", touch); want(await S("S.stones") > 0, tag + "with stones on the cairn");
        await press("tab-system", touch); await press("sound", touch); want(await run("document.getElementById('sound').getAttribute('aria-pressed')") === "true", tag + "sound turns on"); await press("back", touch); await press("menu-record", touch); want(await run("document.documentElement.scrollWidth") <= w, tag + "no sideways scroll at the end");
      }
    }
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length || bad ? 1 : 0;
  });
}
main().catch((e) => { console.error(e); process.exit(1); });
