"use strict";
/* Captures of AIRGLOW in headless Chrome:  node avengers-helicarrier/capture.js <out-dir> [state ...]
   The clock is stopped; each state is reached with the same functions the page uses. Fails on console errors and outside requests. */
const fs = require("node:fs"), path = require("node:path"), [outDir, ...wanted] = process.argv.slice(2);
if (!outDir) { console.error("usage: node avengers-helicarrier/capture.js <out-dir> [state ...]"); process.exit(2); }
const ask = "for (const p of CORE.POSTS) g.ask(p.id); g.events.length = 0;", quiet = "S.speak.left = 0;", rings = `${ask} g.close();`, orbit = `${rings} g.turn(g.now - g.watch.began); g.meet();`, deck = `${orbit} C.after(); g.board(); C.show("deck");`;
const turn = (n) => `for (const id of g.order.slice(0, ${n})) { g.flip(id); C.step(CORE.BUSY + .1); }`, look = `${deck} ${turn(6)} g.fly(); C.after(); C.step(CORE.FLIGHT + 1);`;
const STATES = {   /* [width, height, script, film pose] */
  "film-calls": [1920, 1080, quiet, true], "film-above": [1920, 1080, `${orbit} C.after(); C.step(2);`, true], "film-map": [1920, 1080, 'C.press(1); C.after(); C.step(2);', true],
  "film-deck": [1568, 882, `${deck}`, "deck"], "film-deck-turned": [1568, 882, `${deck} ${turn(3)}`, "deck"], "film-desk": [1580, 900, `${deck} g.choose("fans"); C.show("desk");`, "desk"],
  "behind": [1920, 1080, `${quiet} S.behind = true; C.size();`],
  "page": [1440, 900, ""], "page-fall": [1440, 900, "C.touch(); C.step(.2, 1 / 60);"], "page-push": [1440, 900, "C.touch(); C.step(.64, 1 / 60);"], "page-rings": [1440, 900, `${rings} g.turn(4.6); C.after(); C.step(1);`], "page-met": [1440, 900, `${rings} C.after(); g.turn(7.1); C.after(); C.step(1);`], "page-layers": [1440, 900, `C.press(1); for (const [, n] of GLASS.TABS) S.layers.add(n); C.after(); C.step(2);`],
  "page-orbit": [1440, 900, `${orbit} C.after(); C.step(2);`], "page-deck": [1440, 900, `${deck} ${turn(2)} g.choose("fans");`], "page-desk": [1440, 900, `${deck} ${turn(2)} g.flip("fans"); C.show("desk"); C.step(.9);`], "page-desk-water": [1440, 900, `${deck} g.choose("tanks"); C.show("desk");`],
  "page-fly": [1440, 900, `${deck} ${turn(6)} g.fly(); C.after(); C.step(1.6);`], "page-look": [1440, 900, look], "page-found": [1440, 900, `${look} while (!g.listen()) g.follow(); C.after(); C.step(1);`], "page-keeper": [1440, 900, `${look} while (!g.listen()) g.follow(); g.call(); C.after(); C.step(1);`], "page-quiet": [1440, 900, `${look} while (!g.listen()) g.follow(); g.call(); g.decide(0); C.after(); C.step(1);`],
  "phone": [360, 740, ""], "phone-rings": [360, 740, `${rings} C.after(); g.turn(7.1); C.after(); C.step(1);`], "phone-deck": [360, 740, `${deck} ${turn(2)}`], "phone-desk": [360, 740, `${deck} g.choose("fans"); C.show("desk");`], "phone-look": [360, 740, look], "phone-keeper": [360, 740, `${look} while (!g.listen()) g.follow(); g.call(); C.after(); C.step(1);`],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [width, height, script, film] = STATES[name]; await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: width < 640 ? 2 : 1, mobile: width < 640 }); await send("Page.navigate", { url: "about:blank" }); await open("/avengers-helicarrier/"); for (let i = 0; i < 200 && !await run("document.readyState === 'complete' && !!window.AIRGLOW").catch(() => false); i++) await sleep(50);
      if (typeof film === "string") await run(`document.head.append(Object.assign(document.createElement("style"), { textContent: ".site-bar, #guide { display: none !important }" })), 1`);
      const over = await run(`(async () => { const C = AIRGLOW, { S, g } = C; await C.ready; C.hold(); C.size(); S.speak.left = 1; ${script} C.after(); ${film === true ? "C.film();" : ""} C.size(); C.step(.05); return document.documentElement.scrollWidth - innerWidth; })()`); if (over > 0 && !film) problems.push(`${name}: ${over} px of sideways scroll`); await sleep(250);
      const tall = film ? height : Math.max(height, await run("document.documentElement.scrollHeight")), shot = await send("Page.captureScreenshot", { format: "png", ...(tall > height ? { captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: tall, scale: 1 } } : {}) }); fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(shot.data, "base64")); console.log(name);
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  });
})();
