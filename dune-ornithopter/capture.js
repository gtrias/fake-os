"use strict";
/* node dune-ornithopter/capture.js [name …]
   Puts captures of the final tribute beside the reference pictures, in compare/. Needs Chrome and refs/dune-ornithopter/.
   node dune-ornithopter/capture.js --visit     a real visit of half a minute: how long a key waits for its picture */
const fs = require("node:fs"), path = require("node:path"), ROOT = path.join(__dirname, ".."), REFS = path.join(ROOT, "refs/dune-ornithopter"), OUT = path.join(__dirname, "compare");
const TRI = (a, b) => { /* the cage turned: first about y, then about x */ const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]; const m = [[ca, 0, sa], [sa * sb, cb, -ca * sb], [-sa * cb, sb, ca * cb]]; return JSON.stringify([0, 1, 2].flatMap((c) => m.map((r) => r[c]))); };
const roll = (m, q) => { const a = JSON.parse(m), c = Math.cos(q), s = Math.sin(q), o = [...a]; for (let r = 0; r < 3; r++) { o[r] = a[r] * c - a[3 + r] * s; o[3 + r] = a[r] * s + a[3 + r] * c; } return JSON.stringify(o); };
const fly = "step: 'mast', beat: 5, v: 5, h: 3", show = (way, x = 1, y = 6) => `show: { x: ${x}, y: ${y}, vx: 0, vy: 0, way: ${way}, vway: 0, flown: 3.4 }`;
/* name: picture, its crop [x, y, w, h], view, light, state, crop of ours in the measures of the layout */
const LIST = {
  "1_module_cold": ["film_003.jpg", [380, 90, 900, 426], "cabin", "cold", `${fly}, ${show(5)}, hdg: 40`, [338, 108, 820, 388]],
  "2_module_red": ["film_004.jpg", [330, 100, 820, 416], "cabin", "red", `${fly}, ${show(5)}, hdg: 40`, [330, 100, 820, 416]],
  "3_module_warm": ["film_001.jpg", [240, 0, 900, 440], "cabin", "warm", `${fly}, ${show(5)}, hdg: 0`, [338, 236, 800, 384]],
  "4_four_spheres": ["render_model2.jpg", [0, 0, 1750, 1692], "near", "warm", `${fly}, ${show(1.5)}, hdg: 8`, [256, 8, 610, 598], roll(TRI(.7854, .6155), .55)],
  "5_compass": ["rnd_Compass-00.jpg", [0, 105, 875, 879], "near", "warm", `${fly}, ${show(5)}, hdg: 8`, [255, 7, 306, 306]],
  "6_horizon_tilted": ["rnd_Pitch-Indicator-01.jpg", [0, 105, 875, 879], "near", "warm", `${fly}, ${show(5)}, roll: -19, nose: -6`, [561, 7, 306, 306]],
  "7_cage_corner": ["rnd_Lat-Long-01.jpg", [875, 105, 875, 879], "near", "warm", `${fly}, ${show(5)}`, [255, 309, 306, 306], roll(TRI(.72, .5), 0)],
  "8_cage_cross": ["rnd_Lat-Long-01.jpg", [0, 105, 875, 879], "near", "warm", `${fly}, ${show(0, .01, .01)}, hdg: 0`, [255, 309, 306, 306]],
  "9_range_finder": ["rnd_Long-Range-Finder-00.jpg", [875, 105, 875, 879], "near", "warm", `${fly}, ${show(1.2)}`, [561, 309, 306, 306]],
  "10_tapes": ["film_007_flat.jpg", [0, 0, 760, 960], "near", "cold", `${fly}, h: 4.4, v: 5.45`, [904, 112, 302, 496]],
  "11_green_pair": ["film_009_flat.jpg", [0, 0, 1260, 608], "near", "green", `${fly}, ${show(3, -.75, .1)}, hdg: 0`, [255, 7, 612, 306], null, "pair"],
  "12_green_four": ["render_model2_green.jpg", [0, 0, 1750, 1692], "near", "green", `${fly}, ${show(3)}, hdg: 8`, [256, 8, 610, 598], roll(TRI(.45, .35), 0)],
  "13_cabin_storm": ["film_011.jpg", [0, 0, 1280, 516], "cabin", "warm", `${fly}, ${show(5)}, t: 3`, [0, 40, 1280, 516]],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); const wanted = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
  if (wanted[0] === "--visit") return withChrome(async ({ send, run, open, problems }) => {
    const key = (type, k, c) => send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: c, ...(type === "keyDown" && k === "Enter" && { text: "\r" }) }); await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open("/dune-ornithopter/");
    await run(`window.waits = []; addEventListener("keydown", (e) => { const t = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => waits.push(Math.round(performance.now() - t)))); }, true); 1`); await key("keyDown", "Enter", 13); await key("keyUp", "Enter", 13);
    for (let i = 0; i < 14; i++) { const [k, c] = [["ArrowUp", 38], ["ArrowRight", 39], ["ArrowDown", 40], ["ArrowLeft", 37]][i % 4]; await key("keyDown", k, c); await sleep(900); await key("keyUp", k, c); await sleep(1100); if (i % 4 === 3) console.log(await run(`JSON.stringify({ waits, scale: SIROCCO.size.k.toFixed(2), pictures: SIROCCO.size.n, step: SIROCCO.S.step, t: SIROCCO.S.t.toFixed(1), plain: document.getElementById("lit").hidden })`)); } console.log(problems);
  });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height, k, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: k, mobile }), shot = async (clip, more) => Buffer.from((await send("Page.captureScreenshot", { ...more, clip: { ...clip, scale: 1 } })).data, "base64");
    for (const [name, [file, crop, view, light, state, area, cage, pair]] of Object.entries(LIST)) {
      if (wanted.length && !wanted.some((w) => name.startsWith(w + "_") || name === w)) continue;
      await size(1280, 858, 2); await open("/dune-ornithopter/");
      const clip = await run(`(async () => { const T = SIROCCO, [x, y, w, h] = ${JSON.stringify(area)}; T.freeze(); await new Promise((r) => setTimeout(r, 200)); T.names(false); T.sharp(.8); T.view("${view}"); T.light("${light}"); T.set({ ${state} }); T.cage(${cage ?? null}); T.settle(); T.tick(1e-6); T.settle(); T.look.eye = [0, 0]; T.paint(); T.paint(); const L = PLATE.LAYOUT[${JSON.stringify(view === "cabin" ? "cabin" : "wide")}], b = document.getElementById("stage").getBoundingClientRect(), s = L.w === 1280 ? Math.max(b.width / 1280, b.height / 620) : Math.min(b.width / L.w, b.height / L.h), ox = L.w === 1280 ? 0 : (b.width - L.w * s) / 2, oy = L.w === 1280 ? 0 : (b.height - L.h * s) / 2; return { x: b.x + ox + x * s, y: b.y + oy + y * s, width: w * s, height: h * s }; })()`);
      await sleep(1000); const ours = await shot(clip, { format: "png" }), ref = fs.readFileSync(path.join(REFS, file)), H = crop[2] / crop[3] > 1.7 ? 420 : 620, wr = H * crop[2] / crop[3], wo = H * clip.width / clip.height, k = H / crop[3], over = crop[2] / crop[3] > 1.7;
      const W = Math.round(over ? Math.max(wr, wo) : wr + wo + 8), all = over ? 2 * H + 8 : H; await send("Page.navigate", { url: "about:blank" }); await sleep(120); await size(W, all + 24, 1);
      await run(`document.documentElement.innerHTML = ${JSON.stringify(`<body style="margin:0;background:#222;color:#ddd;font:13px/24px sans-serif"><div style="display:flex;flex-direction:${over ? "column" : "row"};gap:8px"><div style="width:${wr}px;height:${H}px;overflow:hidden;position:relative"><img src="data:image/jpeg;base64,${ref.toString("base64")}" style="position:absolute;transform-origin:0 0;transform:scale(${k}) translate(${-crop[0]}px,${-crop[1]}px)"></div><img src="data:image/png;base64,${ours.toString("base64")}" style="width:${wo}px;height:${H}px"></div>&nbsp;${over ? "above" : "left"}: ${file} · ${over ? "below" : "right"}: SIROCCO</body>`)}; Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`);
      fs.writeFileSync(path.join(OUT, `compare_${name}.jpg`), await shot({ x: 0, y: 0, width: W, height: all + 24 }, { format: "jpeg", quality: 86 })); console.log(name);
    }
    if (problems.length) { console.log(problems); process.exitCode = 1; }
  });
})();
