"use strict";
/* Captures in headless Chrome, one browser for all: the screen alone, 1000 px wide (two for each unit), or the whole page.
   States are set through window.RECKONING with its clock held. Usage: node starship-troopers-nav/capture.js <out-dir> [state ...] */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const DAY = "S.date = Date.UTC(2026, 11, 29); X.act('sweep'); ", JUP = DAY + "X.choose('jupiter'); X.advance(1); ", RUN = JUP + "X.draw('A'); X.advance(3.4); ";
const WEIGH = RUN + "X.go('weigh'); X.scales(); X.advance(.3); ", ROCK = WEIGH + "X.act('close'); X.act('take'); X.act('go'); X.go('rock'); ", LAND = ROCK + "S.voyage.burn = VOYAGE.burn(S.rock.rock, 0, 60); S.voyage.burn.lost = 0; X.go('land'); ";
const SET = "document.getElementById('look').click(); ";
/* name: [script, width of the window, reduced motion] */
const STATES = {
  "plot-start": [DAY + "X.advance(.02);"], "plot-mars": [DAY + "X.advance(1);"], "plot-uranus": [DAY + "X.advance(1.8);"], "plot-hold": [DAY + "X.advance(3.09);"],
  "plot-ring": [JUP + "X.draw('A'); X.advance(.9);"], "plot-line": [JUP + "X.draw('C'); X.advance(2.3);"], "plot-done": [RUN], "plot-via": [RUN + "X.draw('C'); X.advance(2.5);"],
  "plot-set": [SET + DAY + "X.advance(1.45);"], "plot-set-hold": [SET + JUP], "plot-set-ring": [SET + JUP + "X.draw('A'); X.advance(1.12);"],
  "find-ring": [SET + RUN + "X.go('weigh'); X.advance(.68);"], "find-here": [SET + RUN + "X.go('weigh'); X.advance(1.3);"], "find-both": [RUN + "X.go('weigh'); X.advance(3);"],
  "weigh-best": [WEIGH], "weigh-bars": [WEIGH + "X.act('close'); X.advance(.2);"],
  "drive-wind": [WEIGH + "X.act('close'); X.act('take'); X.advance(.6);"], "drive-go": [WEIGH + "X.act('close'); X.act('take'); X.act('go'); X.advance(2.2);"], "drive-white": [WEIGH + "X.act('close'); X.act('take'); X.act('go'); X.advance(3.2);"],
  "rock": [ROCK + "S.t = 0; X.advance(.4);"], "rock-turn": [ROCK + "X.steer(-Math.sign(S.rock.rock.off) * 3.6); S.t = 0; X.advance(.5);"], "rock-set": [SET + ROCK + "S.t = 0; X.advance(.75);"], "rock-past": [ROCK + "X.steer(-Math.sign(S.rock.rock.off) * 3.6); X.act('burn'); X.advance(3.6);"],
  "site": [LAND + "X.advance(.1);"], "fall": [LAND + "X.act('land'); X.advance(2.6);"], "fall-done": [LAND + "X.act('land'); X.advance(7);"],
  "news": [LAND + "X.act('land'); X.go('news');"], "school": ["X.go('school');"],
  "page": [RUN, 1440], "page-set": [SET + JUP, 1440], "calm": ["X.act('plot');", 1280, true],
  "phone-plot": [RUN, 360], "phone-find": [RUN + "X.go('weigh'); X.advance(3);", 360], "phone-best": [WEIGH, 360], "phone-bars": [WEIGH + "X.act('close'); X.advance(.2);", 360], "phone-drive": [WEIGH + "X.act('close'); X.act('take'); X.advance(3);", 360],
  "phone-rock": [ROCK + "S.t = 0; X.advance(.5);", 360], "phone-site": [LAND, 360], "phone-fall": [LAND + "X.act('land'); X.advance(3);", 360], "phone-news": [LAND + "X.act('land'); X.go('news');", 360], "phone-school": ["X.go('school');", 360],
};

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [script, width = 1100, calm = false] = STATES[name], phone = width < 640, whole = /^(page|calm|phone)/.test(name);
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height: phone ? 740 : 900, deviceScaleFactor: phone ? 1.5 : 1, mobile: phone });
      await open("/starship-troopers-nav/");
      await run(`document.fonts.ready.then(() => { const X = RECKONING, S = X.S; X.hold(); ${script} })`);
      if (!whole) await run("document.activeElement.blur()");
      await sleep(200);
      const wide = await run("document.documentElement.scrollWidth - innerWidth");
      if (wide > 0) problems.push(`${name}: ${wide} px of sideways scroll`);
      const clip = await run(whole ? `({ x: 0, y: 0, width: innerWidth, height: ${phone ? "document.documentElement.scrollHeight" : "innerHeight"} })` : `(() => { const r = document.querySelector(".scr:not([hidden])").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: phone, clip: { ...clip, scale: whole ? 1 : 1000 / clip.width } });
      fs.writeFileSync(path.join(out, `cap_${name}.png`), Buffer.from(shot.data, "base64"));
    }
    for (const p of problems) console.log("PROBLEM " + p);
    process.exitCode = problems.length ? 1 : 0;
  });
})();
