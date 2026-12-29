"use strict";
/* node pacific-rim-uprising/capture.js [name …]
   Puts captures of the final tribute under the reference pictures, in compare/. Needs Chrome and refs/pacific-rim-uprising/.
   node pacific-rim-uprising/capture.js --visit     a real visit of half a minute: how long a key waits for its picture */
const fs = require("node:fs"), path = require("node:path"), ROOT = path.join(__dirname, ".."), REFS = path.join(ROOT, "refs/pacific-rim-uprising"), OUT = path.join(__dirname, "compare"), D = "Pacific-Rim_Design-and-VFX_";
/* name: picture, height of the picture at a width of 1568, state of ours */
const near = "T.auto((S) => ({ to: [S.L.x, S.L.y] })); T.start(); ", until = (step, p) => `for (let i = 0; i < 9000 && !(T.S.step === "${step}" && T.S.p >= ${p}); i++) T.tick(1 / 30); `;
const LIST = {
  "1_visor_over_the_harbour": [D + "RET_BP_03.jpg", 667, near + until("raise", .95) + "for (const h of [T.S.L, T.S.R]) { h.x = 0; h.y = 0; } T.S.G = { x: 0, y: 0 }; T.S.gap = 0; T.S.load = 50;"],
  "2_visor_lines": [D + "Territory_Studio_UIFinals_0011.jpg", 726, near + until("wade", .4) + "for (const h of [T.S.L, T.S.R]) { h.x = 0; h.y = 0; } T.S.G = { x: 0, y: 0 }; T.S.gap = 0; T.S.load = 50; T.look.black = true;"],
  "3_visor_apart": [D + "RET_BP_02.jpg", 667, near + until("raise", .8) + "T.S.L.x = T.S.L.y = 0; T.S.R.x = .55; T.S.R.y = .52; T.S.G = { x: 0, y: 0 }; T.S.gap = .757; T.S.load = 50; T.look.heat = 1; T.look.black = true;"],
  "4_start": [D + "Territory_Studio_UIFinals_0041.jpg", 726, "T.start(); for (const h of [T.S.L, T.S.R]) { h.x = 0; h.y = 0; } T.S.gap = .1; T.look.dark = 1;"],
  "5_cabin": ["Pacific-Rim-6.jpg", 646, near + until("raise", .6) + "T.show('cabin');"],
  "6_crew": [D + "POD2D_03.jpg", 667, near + until("raise", .6) + "T.show('crew');"],
  "7_chart": [D + "POD2D_04.jpg", 667, near + until("wade", .6) + "T.show('chart');"],
  "8_office": [D + "Territory_Studio_UIFinals_006.jpg", 726, near + until("raise", .6) + "T.show('office');"],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), wanted = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
  if (wanted[0] === "--visit") return withChrome(async ({ send, run, open, problems }) => {
    const key = (type, k, c) => send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: c, ...(type === "keyDown" && k === "Enter" && { text: "\r" }) }); await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open("/pacific-rim-uprising/");
    await run(`window.waits = []; addEventListener("keydown", (e) => { const t = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => waits.push(Math.round(performance.now() - t)))); }, true); 1`); await key("keyDown", "Enter", 13); await key("keyUp", "Enter", 13);
    /* a visitor who looks at the red ring and goes there */
    const KEYS = { left: ["ArrowLeft", 37], right: ["ArrowRight", 39], up: ["ArrowUp", 38], down: ["ArrowDown", 40] }; let down = []; const from = Date.now(); let said = 0;
    while (Date.now() - from < 170e3) { const s = await run(`(() => { const S = TANDEM.S; return { dx: S.L.x - S.R.x, dy: S.L.y - S.R.y, step: S.step, p: S.p }; })()`); if (s.step === "done") break; const want = [Math.abs(s.dx) > .07 ? s.dx > 0 ? "right" : "left" : "", Math.abs(s.dy) > .07 ? s.dy > 0 ? "up" : "down" : ""].filter(Boolean); for (const k of down) if (!want.includes(k)) await key("keyUp", ...KEYS[k]); for (const k of want) if (!down.includes(k)) await key("keyDown", ...KEYS[k]); down = want; await sleep(130);
      if (Date.now() - said > 15e3) { said = Date.now(); console.log(await run(`JSON.stringify({ step: TANDEM.S.step, p: +TANDEM.S.p.toFixed(2), scale: +TANDEM.size.k.toFixed(2), picture: Math.round(TANDEM.size.took), keys: waits.length, median: [...waits].sort((a, b) => a - b)[waits.length >> 1], worst: Math.max(...waits) })`)); } }
    console.log(await run(`JSON.stringify({ step: TANDEM.S.step, work: TANDEM.S.work, tide: TANDEM.S.tide, worst: Math.max(...waits), over: waits.filter((w) => w > 500).length, of: waits.length })`), problems);
  });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    for (const [name, [file, h, state]] of Object.entries(LIST)) {
      if (wanted.length && !wanted.some((w) => name.startsWith(w))) continue;
      await size(1568, h + 45 + 124); await open("/pacific-rim-uprising/"); const clip = await run(`(async () => { const T = TANDEM; T.freeze(); T.sharp(1); T.clock(2); ${state} T.tick = null; T.paint(); await new Promise((r) => setTimeout(r, 100)); const b = document.getElementById("stage").getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height, scale: 1 }; })()`);
      const ours = await send("Page.captureScreenshot", { format: "png", clip }), ref = fs.readFileSync(path.join(REFS, file)); await size(1568, 2 * h + 6); await send("Page.navigate", { url: "about:blank" }); await sleep(150);
      await run(`document.body.style.cssText = "margin:0;background:#888"; document.body.innerHTML = ${JSON.stringify(`<img style="display:block;width:1568px;height:${h}px;margin-bottom:6px" src="data:image/jpeg;base64,${ref.toString("base64")}"><img style="display:block;width:1568px" src="data:image/png;base64,${ours.data}">`)}; Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`);
      const both = await send("Page.captureScreenshot", { format: "jpeg", quality: 84 }); fs.writeFileSync(path.join(OUT, `compare_${name}.jpg`), Buffer.from(both.data, "base64")); console.log(name);
    } if (problems.length) console.log(problems);
  });
})();
