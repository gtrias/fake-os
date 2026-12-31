"use strict";
/* Captures with the headless Chrome of tools/chrome.mjs, one browser for all states.
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */
const fs = require("node:fs"), path = require("node:path");
const [, , outDir, ...wanted] = process.argv; if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
/* The frames are 1920 x 800, so the canvas alone is taken in that shape. Page states keep the guide. */
const go = (s) => `G.open('${s}'); G.settle();`, full = "U.rect = [0, 0, 1920, 800];", rich = "U.grains = 240000;";
const wipe = (x, z, n = 26, w = .12) => `{ const [x, z] = [${x}, ${z}]; g.down = false; g.move(x - ${w}, z); g.down = true; for (let i = 0; i < ${n}; i++) g.move(x - ${w} + ${2 * w} * i / ${n - 1}, z + (i % 2 ? .06 : -.06)); g.down = false; }`;
const site = (s) => `${go("sand")} g.go('valley'); g.beaten.valley = true; g.enter('${s}'); g.events.length = 0; G.look(SAND.EYE[innerWidth < 640 ? 'tall' : 'play']); G.draw(); U.morph = 1;`;
const STATES = {   /* [width, height, script, whole page, reduced motion] */
  "bay-lift": [960, 400, `g.lift(1); G.advance(1.15); g.phase = 'raise'; g.raise = 1; U.rings = [{ u: 15.5, v: 0, k: 1, flip: 15, t: 1.0 }]; U.open = 1; U.power = 1; ${full}`], "bay-flat": [960, 400, `U.power = 1; U.open = 0; g.raise = .04; ${full}`], "bay-apart": [960, 400, `g.raise = 1; g.go('find'); g.spread = 1; U.open = 1; U.power = 1; g.pick = -1; ${full}`],
  "wall": [960, 1200, `g.raise = 1; U.open = 1; U.power = 1; g.clock = 4; U.rect = [320, 0, 480, 600];`], "bed": [960, 400, `${go("bed")} U.eyes = 0; U.power = 1; ${full}`], "bed-up": [960, 400, `${go("bed")} g.phase = 'up'; g.up = 1; U.eyes = 1; U.turned = .42; U.power = 1; ${full}`], "hall": [960, 400, `${go("hall")} U.show = 0; ${full}`],
  "table": [960, 400, `${rich} ${go("sand")} ${full}`], "lorry": [960, 400, `${rich} ${site("town")} ${wipe(-.36, -.32)} G.advance(1.2); G.look({ eye: [-.95, .95, .62], at: [-.22, .0, -.16], roll: 0 }); ${full}`],
  "page": [1440, 900, "", true], "page-find": [1440, 900, "g.raise = 1; g.go('find'); g.spread = 1; U.open = 1;", true], "page-tune": [1440, 900, "g.raise = 1; g.go('tune'); g.spread = 1; U.open = 1; g.your = [2.6, .62];", true], "page-whole": [1440, 900, "g.raise = 1; g.go('whole'); g.spread = 1; U.open = 1; g.heal = 1;", true], "page-read": [1440, 900, "g.raise = 1; g.go('tune'); g.spread = 1; U.open = 1; U.read = U.readTo = 1;", true],
  "page-talk": [1440, 900, `${go("bed")} U.eyes = 1;`, true], "page-up": [1440, 900, `${go("bed")} g.phase = 'up'; g.up = 1; U.eyes = 1; U.turned = .5;`, true], "page-table": [1440, 900, `${rich} ${go("sand")}`, true], "page-rise": [1440, 900, `${rich} ${go("sand")} g.beat(0, 0); G.draw(); G.advance(1.3);`, true], "page-valley": [1440, 900, `${rich} ${go("sand")} g.beat(0, 0); G.draw(); G.advance(2.6); g.beat(0, 0); G.advance(1.5);`, true],
  "page-town": [1440, 900, `${rich} ${site("town")} ${wipe(-.36, -.32)} G.advance(1); g.beat(.2, .1); G.advance(.75);`, true], "page-ferry": [1440, 900, `${rich} ${site("ferry")} G.advance(1); g.beat(-.4, .1); G.advance(.35);`, true], "page-road": [1440, 900, `${rich} ${site("road")} ${wipe(-.1, .14)} ${wipe(.1, .16)} g.beat(.1, .2); G.advance(.6);`, true], "page-home": [1440, 900, `${rich} for (const s of ['town', 'ferry', 'road']) g.done[s] = true; ${go("sand")} g.phase = 'home'; g.sand.set('home'); G.look(SAND.EYE.play); G.draw(); U.morph = 1; U.glow = 1;`, true], "page-hall": [1440, 900, `${go("hall")} U.show = 1; U.you = 'you';`, true],
  "phone": [360, 760, "", true], "phone-find": [360, 760, "g.raise = 1; g.go('find'); g.spread = 1; U.open = 1;", true], "phone-tune": [360, 760, "g.raise = 1; g.go('tune'); g.spread = 1; U.open = 1;", true], "phone-talk": [360, 760, `${go("bed")} U.eyes = 1;`, true], "phone-valley": [360, 760, `${go("sand")} g.beat(0, 0); G.draw(); G.advance(2.6); g.beat(0, 0); G.advance(1.5);`, true], "phone-road": [360, 760, `${site("road")} ${wipe(-.1, .14)} G.advance(.6);`, true], "phone-hall": [360, 760, `${go("hall")} U.show = 1;`, true],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.GROTTO_HOLD = true;" });   // no loop: only the pictures that are asked for
    const list = wanted.length ? wanted : Object.keys(STATES);
    for (const name of list) {
      const [width, height, script, page] = STATES[name], phone = width < 640; await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: page ? +(process.env.DPR || 1) : 2, mobile: phone }); await open("/black-panther-wakanda/"); await run("GROTTO.ready.then(() => 1)");
      if (!page) await run("document.head.append(Object.assign(document.createElement('style'), { textContent: '.site-bar, .guide, .spots { display: none !important } main { min-height: 0 !important }' })), 1");
      const ms = await run(`(() => { const q = performance.now(), G = window.GROTTO, U = G.ui, g = G.game; G.settle(); g.clock = 31.4; ${script} g.events.length = 0; if (${!!page}) { G.step(0); G.settle(); G.step(0); U.rect = null; G.step(0); } G.advance(0); document.getElementById('view').getContext('webgl2').finish(); return Math.round(performance.now() - q); })()`); await sleep(500);
      const tall = page ? await run("document.documentElement.scrollHeight") : height, over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.max(height, tall), scale: 1 } }); fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(shot.data, "base64")); console.log(name, ms, "ms");
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  });
})();
