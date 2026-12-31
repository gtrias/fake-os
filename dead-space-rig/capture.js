"use strict";
/* Captures of WICK in headless Chrome: node dead-space-rig/capture.js <out-dir> [state …]
   The page's clock is stopped, so every capture is the same. Size of the frames: 1920 x 1080 below the bar. */
const fs = require("node:fs"), path = require("node:path"), [out, ...only] = process.argv.slice(2);
if (!out) { console.error("usage: node dead-space-rig/capture.js <out-dir> [state …]"); process.exit(2); }
const pack = "W.skip();W.open('inventory');W.finish();", full = "W.skip();W.g.at=1;W.room();W.openShop();W.finish();";
const STATES = {
  call: "W.step(1)", card: "W.skip();", hexagon: "W.skip();W.open('map');W.step(.5)", inventory: pack, menu: pack + "W.S.sel=7;W.S.menu=0;W.draw();", map: "W.skip();W.g.at=1;W.g.got=['glass','lead'];W.g.pack[0]='glass';W.g.pack[1]='lead';W.room();W.open('map');W.finish();", tasks: "W.skip();W.g.got=['glass','lead'];W.open('tasks');W.finish();", records: "W.skip();W.open('records');W.finish();", reader: "W.skip();W.open('records');W.finish();W.type(1);W.step(9)", supply: full + "W.g.chits=640;W.S.shopRow=1;W.draw();W.pick();", supplylist: full,
  fan: "W.skip();W.g.at=2;W.g.got=['glass','lead'];W.room();", boiler: "W.skip();W.g.at=3;W.g.got=['glass','lead','belt'];W.g.fitted=['glass'];W.g.pack[1]='belt';W.g.pack[0]='lead';W.room();", end: "W.skip();W.g.at=3;W.g.lit=true;W.g.warm=100;W.S.warm=100;W.ring('end');", flag: "W.skip();W.flag('DONE');W.step(1)",
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    for (const [width, height, suffix] of [[1920, 1080, ""], [360, 800, "-360"]]) for (const [name, script] of Object.entries(STATES)) {
      if (only.length && !only.includes(name + suffix)) continue; const mobile = width < 700; await send("Emulation.setDeviceMetricsOverride", { width, height: height + (mobile ? 0 : 46), deviceScaleFactor: mobile ? 2 : 1, mobile });
      await open("/dead-space-rig/"); await run(`(async () => { const W = WICK; W.hold(); document.documentElement.classList.add('wickstill'); ${script}; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); await document.fonts.ready; })()`); await sleep(120);
      // An animation in the middle of its way is set to the time of the page's own clock.
      await run(`document.getAnimations().forEach((a) => { a.pause(); const t = a.effect.getComputedTiming(); a.currentTime = t.iterations === Infinity ? 0 : ${name === "hexagon" ? "Math.min(500, t.endTime)" : name === "flag" ? "1000" : "t.endTime"}; })`); await sleep(120);
      const wide = await run("document.documentElement.scrollWidth - innerWidth"); const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: mobile, ...(mobile ? {} : { clip: { x: 0, y: await run("document.getElementById('stage').getBoundingClientRect().top"), width, height, scale: 1 } }) }); fs.writeFileSync(path.join(out, name + suffix + ".png"), Buffer.from(shot.data, "base64")); console.log(name + suffix, wide > 0 ? `WIDER BY ${wide}` : "", problems.splice(0).join(" | "));
    }
  });
})();
