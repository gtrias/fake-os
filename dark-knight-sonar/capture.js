"use strict";
/* Captures with the headless Chrome of tools/chrome.mjs, one browser for all states.
   Usage: node capture.js <out-dir> [state ...]   (default: every state) */
const fs = require("node:fs"), path = require("node:path");
const [, , outDir, ...wanted] = process.argv; if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
/* The frames are 1000 x 426, so the canvas alone is taken at that size. Page states keep the guide. */
const bare = "document.head.append(Object.assign(document.createElement('style'), { textContent: '.site-bar, .guide, #mark, #tags { display: none !important }' }));";
const at = (r, c) => r * 48 + c, find = "G.start(7); G = window.UNDERTONE; S = G.S;", eye = (r, c, z) => `Object.assign(G.ui, { row: ${r}, col: ${c}, rowTo: ${r}, colTo: ${c}, zoom: ${z}, zoomTo: ${z} });`;
const STATES = {   /* [width, height, script, whole page, reduced motion] */
  "wall": [1000, 426, bare], "close": [1000, 426, bare + eye(2.1, 20, 1)], "desk": [1000, 426, bare + "G.ui.at = { x: -5.3, y: 1.8, z: -15.6, yaw: .42, pitch: -.13, roll: 0, fov: 48.2 };"], "back": [1000, 426, bare + "S.phase = 'burn'; S.burn = .11; S.t = 1; G.ui.back = 1;"], "sparks": [1000, 426, bare + "S.phase = 'burn'; S.burn = .17; G.ui.back = 1; G.draw(); G.advance(.9);"],
  "look": [1000, 426, bare + "S.phase = 'look'; S.sel = G.game.cell();"], "through": [1000, 426, bare + "G.game.enter(); G.game.move(8, 0); G.S.far.a = 1.32 * Math.sign(G.S.far.a);"],
  "page": [1440, 900, "", true], "page-ring": [1440, 900, "G.game.select(100); G.act('echo'); G.advance(3); G.game.select(210); G.act('echo'); G.advance(3);", true], "page-look": [1440, 900, "S.sel = G.game.cell(); G.game.open();", true], "page-inside": [1440, 900, "G.game.enter(); G.game.move(4, 0);", true], "page-choice": [1440, 900, "S.phase = 'choice'; for (let i = 0; i < 214; i++) S.heard.add(i);", true], "page-kept": [1440, 900, "S.phase = 'kept';", true], "page-quiet": [1440, 900, "S.phase = 'quiet'; G.ui.back = 1;", true],
  "page-found": [1440, 900, "G.game.enter(); { const h = G.game.her(); Object.assign(S.far, { x: h.x + 1.4, z: h.z + 2 }); } S.phase = 'found';", true], "page-follow": [1440, 900, "S.sel = G.game.cell(); S.phase = 'follow'; S.walk = .55;", true], "page-burn": [1440, 900, "S.phase = 'burn'; S.burn = .45; G.ui.back = 1; G.draw(); G.advance(.6);", true],
  "phone": [360, 760, "", true], "phone-look": [360, 760, "S.sel = G.game.cell(); G.game.open();", true], "phone-inside": [360, 760, "G.game.enter(); G.game.move(12, .1);", true],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.UNDERTONE_HOLD = true;" });   // no loop: only the pictures that are asked for
    const list = wanted.length ? wanted : Object.keys(STATES);
    for (const name of [list[0], ...list]) {   // the first picture of a new browser can be black, so it is taken twice
      const [width, height, script, page] = STATES[name], phone = width < 640; await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: +(process.env.DPR || 1), mobile: phone }); await open("/dark-knight-sonar/"); await sleep(300);
      if (!page) await run("document.querySelector('main').style.minHeight = '426px'");
      const ms = await run(`(() => { const q = performance.now(); let G = window.UNDERTONE, S; ${find} G.freeze(); G.clock(31.4); ${script} G.draw(${/look|inside|kept|through|found|follow/.test(name) ? 1 : true}); document.getElementById('view').getContext('webgl2').finish(); return Math.round(performance.now() - q); })()`); await sleep(700);
      const tall = page ? await run("document.documentElement.scrollHeight") : height, over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.max(height, tall), scale: 1 } }); fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(shot.data, "base64")); console.log(name, ms, "ms");
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  });
})();
