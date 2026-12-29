"use strict";
/* Captures of DRIFTVISOR in headless Chrome:  node ready-player-one-oasis/capture.js <out-dir> [state ...]
   The clock is stopped; each state is reached with the same functions the page uses. Fails on console errors, outside requests and sideways scroll. */
const fs = require("node:fs"), path = require("node:path"), [outDir, ...wanted] = process.argv.slice(2);
if (!outDir) { console.error("usage: node ready-player-one-oasis/capture.js <out-dir> [state ...]"); process.exit(2); }
const on = "D.show('visor'); D.step(3);", look = `${on} g.close(); D.after(); D.step(.6);`, face = (what) => `g.turnTo(g.stop.things.find((t) => ${what})); D.step(1.6);`, go = (n) => `${on} for (let i = 0; i < ${n}; i++) { g.close(); g.turnTo(g.stop.things.find((t) => t.right)); g.step(1); g.through(); g.land(); } D.after(); D.step(3);`, at = (n) => `${go(n)} g.close(); D.after(); D.step(.6);`;
const design = (dress, values = "") => `${look} S.dress = "${dress}"; S.signal = 0; D.film({ w: 1600, h: 680, bare: true${values} });`, tunnel = (t) => `D.show('start'); S.tt = ${t}; D.film({ w: 1600, h: 660 });`;
const prize = `${at(4)} ${face("t.right")} g.through(); g.land(); D.after(); D.step(3);`;
const STATES = {   /* [width, height, script] */
  "film-cyan": [1600, 680, design("cyan", ", values: { dress: 'cyan', signal: 0, read: { range: 66, age: 25, pulse: 82, height: 28 }, score: 35390, height: 0, bare: true }")],
  "film-red": [1600, 680, design("red", ", values: { dress: 'red', signal: 1, read: { range: 48, age: 82, pulse: 283, height: 36 }, score: 37890, height: 0 }")],
  "film-menu": [1600, 680, design("menu", ", values: { dress: 'menu', signal: .2, read: { range: 63, age: 88, pulse: 74, height: 5 }, score: 9288, height: 0, n: 1, name: 'THE CANAL', clock: '21:19', list: [{ text: 'DOOR 08 M' }, { text: 'DOOR 62 M', on: true }] }")],
  "film-lens": [1600, 670, `${on} D.film({ w: 1600, h: 670, lens: [755, 337, 435, 166] });`],
  "film-scan": [1600, 660, `${look} ${face("t.right")} g.closer(); D.after(); D.step(2); D.film({ w: 1600, h: 660 });`],
  ...Object.fromEntries([["002", 0], ["004", .203], ["005", .4], ["006", .57], ["008", .74], ["009", .85], ["010", .94]].map(([n, t]) => [`film-tunnel-${n}`, [1600, 660, tunnel(t)]])),
  "page-off": [1440, 900, ""], "page-tunnel": [1440, 900, "D.show('start'); D.step(4.4);"], "page-message": [1440, 900, on], "page-look": [1440, 900, look], "page-air": [1440, 900, `${look} ${face("!t.real")}`], "page-real": [1440, 900, `${look} ${face("t.right")}`], "page-scan": [1440, 900, `${look} ${face("t.right")} g.closer(); D.after(); D.step(2);`], "page-scan-air": [1440, 900, `${look} ${face("!t.real")} g.closer(); D.after(); D.step(2);`], "page-fly": [1440, 900, `${look} ${face("t.right")} g.through(); D.after(); D.step(1.3);`],
  "page-canal": [1440, 900, `${at(1)} ${face("t.right")}`], "page-arches": [1440, 900, `${at(2)} ${face("t.right")}`], "page-towers": [1440, 900, `${at(3)} ${face("t.kind === 'voice'")}`], "page-dome": [1440, 900, at(4)], "page-up": [1440, 900, `${at(4)} ${face("t.right")}`], "page-give": [1440, 900, `${prize} g.close(); D.after(); D.step(.5);`], "page-done": [1440, 900, `${prize} g.close(); g.give("next"); D.after(); D.step(9);`],
  "page-red": [1440, 900, `${look} S.dress = "red"; ${face("t.right")}`], "page-menu": [1440, 900, `${at(2)} S.dress = "menu"; for (const t of g.stop.things) { g.turnTo(t); g.step(1); } ${face("t.right")}`], "page-low": [1366, 640, `${look} ${face("t.right")}`],
  "phone-off": [360, 740, ""], "phone-message": [360, 740, on], "phone-look": [360, 740, `${look} ${face("t.right")}`], "phone-scan": [360, 740, `${look} ${face("t.right")} g.closer(); D.after(); D.step(2);`], "phone-voice": [360, 740, `${at(3)} ${face("t.kind === 'voice'")}`], "phone-red": [360, 740, `${look} S.dress = "red"; ${face("t.right")}`], "phone-done": [360, 740, `${prize} g.close(); g.give("next"); D.after(); D.step(9);`],
};
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"); fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [width, height, script] = STATES[name]; await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: width < 640 ? 2 : 1, mobile: width < 640 }); await open("/ready-player-one-oasis/");
      const over = await run(`(async () => { await document.fonts.ready; const D = DRIFTVISOR, { S, g } = D; D.hold(); S.sharp = 1; D.size(); ${script} D.draw(); D.draw(); return [document.documentElement.scrollWidth - innerWidth, Math.round(S.ms)]; })()`); if (over[0] > 0 && !name.startsWith("film")) problems.push(`${name}: ${over[0]} px too wide`);
      const tall = name.startsWith("film") ? height : Math.max(height, await run("document.documentElement.scrollHeight")), shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: tall > height, clip: { x: 0, y: 0, width, height: tall, scale: 1 } }); fs.writeFileSync(path.join(outDir, name + ".png"), Buffer.from(shot.data, "base64")); console.log(name, width, tall, over[1] + " ms");
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  });
})();
