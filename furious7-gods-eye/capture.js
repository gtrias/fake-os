"use strict";
/* Captures of SKYGLASS in headless Chrome:  node furious7-gods-eye/capture.js <out-dir> [state ...] [visit]
   The clock is stopped; each state is reached with the same functions the page uses. Fails on console errors, outside requests and sideways scroll. */
const fs = require("node:fs"), path = require("node:path"), [outDir, ...names] = process.argv.slice(2), visit = names.includes("visit"), wanted = names.filter((n) => n !== "visit");
if (!outDir) { console.error("usage: node furious7-gods-eye/capture.js <out-dir> [state ...] [visit]"); process.exit(2); }
const FILM = [1440, 600], PAGE = [1440, 900], PHONE = [360, 740], end = "S.t = 99; ", age = "K.case.set('years', 60); ", light = "K.case.set('lamp', 50); ", open = (n) => `K.act('search'); K.pick(${n}); ${end}`, all = "for (const m of ['hair', 'ear', 'brow', 'chin']) K.case.check(m); K.case.mark = null; ";
const found = `${age}${light}${open(3)}${all}K.act('yes'); `, trace = (n) => `${found}for (let i = 0; i < ${n}; i++) K.act('next'); S.way = ${n}; `, tell = `${trace(4)}K.act('next'); `, power = `${tell}K.act('tell'); `;
const STATES = {
  "film-search": [...FILM, "K.act('search'); S.t = .1; K.step(1.5);"], "film-fix": [...FILM, "K.act('search'); S.t = 3.2;"], "film-match": [...FILM, `K.act('search'); ${end}`], "film-head": [...FILM, `${age}K.show('head'); S.swing = 0; S.goal = S.yaw = 27;`],
  "film-town": [...FILM, `${found}K.act('next'); K.act('next'); S.way = 2;`], "film-square": [...FILM, tell], "film-globe": [...FILM, "K.show('feed');"], "film-wipe": [...FILM, "K.show('head'); S.wipe = .35;"],
  "page-ask": [...PAGE, ""], "page-search": [...PAGE, "K.act('search'); S.t = 1.4;"], "page-fix": [...PAGE, "K.act('search'); S.t = 3.2;"], "page-wrong": [...PAGE, `K.act('search'); ${end}K.mark('brow');`], "page-out": [...PAGE, `K.act('search'); ${end}K.mark('brow'); K.act('no');`], "page-dark": [...PAGE, `${age}${open(3)}`], "page-marta": [...PAGE, `${age}${open(1)}`], "page-owen": [...PAGE, `${age}${open(2)}`], "page-ida": [...PAGE, `${age}${light}${open(4)}K.mark('ear');`], "page-rosa": [...PAGE, `${age}${open(5)}`],
  "page-her": [...PAGE, `${age}${light}${open(3)}${all}`], "page-ear": [...PAGE, `${age}${light}${open(3)}K.mark('ear');`], "page-trace": [...PAGE, trace(3)], "page-nobody": [...PAGE, "K.show('trace');"], "page-tell": [...PAGE, tell], "page-stopped": [...PAGE, `${trace(1)}K.act('stop');`], "page-power": [...PAGE, power], "page-off": [...PAGE, `${power}K.act('off'); S.dark = .5;`], "page-low": [1366, 640, `K.act('search'); ${end}`], "page-mid": [1024, 768, `K.act('search'); ${end}K.mark('brow');`],
  "phone-ask": [...PHONE, ""], "phone-search": [...PHONE, "K.act('search'); S.t = 1.4;"], "phone-match": [...PHONE, `K.act('search'); ${end}`], "phone-mark": [...PHONE, `K.act('search'); ${end}K.mark('brow');`], "phone-head": [...PHONE, `${age}K.show('head'); S.swing = 0;`], "phone-trace": [...PHONE, trace(2)], "phone-tell": [...PHONE, tell], "phone-feed": [...PHONE, power],
};
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"); fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open: go, problems }) => {
    for (const name of names.length ? wanted : Object.keys(STATES)) {
      const [width, height, script] = STATES[name], film = name.startsWith("film"), phone = width < 640; await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone }); await go("/furious7-gods-eye/");
      const over = await run(`(async () => { await document.fonts.ready; const K = SKYGLASS, S = K.S; K.hold(); ${film ? "K.view.canvas.style.cssText = 'position:fixed;inset:0;width:1440px;height:600px;min-width:0;z-index:9999';" : ""} S.sharp = 2; K.fit(2); ${script} S.wipe = ${name === "film-wipe" ? .35 : 1}; if (K.case.person) { S.pct = K.case.confidence(K.case.person); S.saw = K.case.seen(K.case.person); } S.pair = K.case.mark ? 1 : 0; ${film ? "" : "K.update();"}
        for (let i = 0; i < 400; i++) { K.draw(); await new Promise((r) => setTimeout(r, 30)); if (!K.busy) break; } K.draw(); return document.documentElement.scrollWidth - innerWidth; })()`);
      const tall = film ? height : Math.max(height, await run("document.documentElement.scrollHeight")), shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: tall > height, clip: { x: 0, y: 0, width, height: tall, scale: 1 } });
      fs.writeFileSync(path.join(outDir, `${name}.png`), Buffer.from(shot.data, "base64")); console.log(name, over > 0 ? `SIDEWAYS SCROLL ${over}` : "", tall); if (over > 0) process.exitCode = 1;
    }
    /* a visit in real time, only with keys: how long every answer takes, how many pictures a second, and the scale the page chose */
    if (visit) {
      await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); const t0 = Date.now(); await go("/furious7-gods-eye/"); await run(`(window.waits = [], addEventListener("keydown", () => { const t = performance.now(), n = SKYGLASS.view.drawn, see = () => SKYGLASS.view.drawn > n ? waits.push(performance.now() - t) : requestAnimationFrame(see); see(); }, true), 1)`);
      const press = async (key, times = 1) => { for (let i = 0; i < times; i++) { const code = { Enter: 13, End: 35, ArrowRight: 39, F2: 113 }[key] ?? key.charCodeAt(0); for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: code, text: type === "keyDown" ? key === "Enter" ? "\r" : key.length === 1 ? key : undefined : undefined }); } }, sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let last = [0, 0];
      for (let turn = 0; turn < 60; turn++) {
        await sleep(1200); const [act, phase, who, screen, sharp, drawn, now, out] = await run("(() => { const K = SKYGLASS, c = K.case; return [document.getElementById('go').dataset.act, c.phase, c.person?.id ?? '', K.S.screen, K.S.sharp, K.view.drawn, performance.now(), c.out.size]; })()"); console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s  ${((drawn - last[0]) / (now - last[1]) * 1000).toFixed(1).padStart(4)} pictures a second, scale ${sharp.toFixed(2)}  ${screen} ${phase} ${who} → ${act}`); last = [drawn, now];
        if (phase === "done") { await sleep(4500); break; } if (act === "skip") continue; if (act === "search" && out === 3) { await press("4"); continue; } await press("Enter"); if (act === "years") { await press("End"); await press("Enter"); } if (act === "lamp") { await press("ArrowRight", 18); await press("Enter"); }
      }
      const waits = await run("waits.map(Math.round)"); console.log(`answers in ms: ${waits.join(" ")}   longest ${Math.max(...waits)}`); if (Math.max(...waits) > 500) process.exitCode = 1;
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); if (problems.length) process.exitCode = 1;
  });
})();
