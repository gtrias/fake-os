"use strict";
/* node nauticrawl-panel/capture.js [name …]
   Puts captures of the final tribute beside the reference pictures, in compare/. Needs Chrome and refs/nauticrawl-panel/.
   node nauticrawl-panel/capture.js --visit     a real night by keyboard, with the page's own clock: how long a key waits for its picture */
const fs = require("node:fs"), path = require("node:path"), ROOT = path.join(__dirname, ".."), REFS = path.join(ROOT, "refs/nauticrawl-panel"), OUT = path.join(__dirname, "compare");
const GO = "const M = MUDLARK, G = () => M.G, go = (n) => { for (let i = 0; i < n; i++) { const a = WORKS.advice(M.G); if (!a.id) { M.skip(.5); continue; } if (a.id === 'again') return; if (a.id.startsWith('lever')) M.lever(a.i, M.G.levers[a.i] + (a.up ? 1 : -1)); else M.touch(a.id); M.skip(1); } }, lit = (n) => { while (M.G.lamps.filter((l) => l.lit).length < n) go(1); };";
/* the frames of the reference as places on our panel; the big glass of one of them alone */
const RED = [227, 54, 1140, 641], BLUE = [300, 173, 1020, 574], OPEN = [0, 0, 1568, 882], NEAR = [608, 108, 834, 469], TUBE = [903, 202, 269, 285], ROUND = [620, 310, 262, 262];
const MOTION = "M.calm(false);", LIST = {
  "1_panel_blue": ["ss6.jpg", null, BLUE, "lit(1); go(9); M.touch('look'); M.skip(2); M.touch('light'); M.touch('light');"],
  "2_panel_red": ["ss2.jpg", null, RED, "lit(1); go(6); M.touch('look'); M.skip(2); G().heat = 95; G().hot = true; M.skip(.5);"],
  "3_panel_low": ["ss4.jpg", null, OPEN, "M.touch('cell'); M.skip(3); M.touch('scope'); M.skip(2); for (let i = 0; i < 3; i++) { M.touch('look'); M.skip(2); }"],
  "4_glass_warning_red": ["ss7_flat.jpg", null, TUBE, "lit(1); go(2); G().heat = 95; G().hot = true; M.skip(1.2);"],
  "5_glass_box_blue": ["ss9_flat.jpg", null, TUBE, "lit(3); go(40);"],
  "6_glass_log": ["ss6_flat.jpg", null, TUBE, "lit(1); go(6);"],
  "7_near_blue": ["ss9.jpg", null, NEAR, "lit(3); go(40); M.touch('menuok');"],
  "8_scope_ping": ["teaser_094.jpg", [332, 58, 576, 576], ROUND, "lit(1); go(7); M.skip(4); M.touch('down'); M.skip(.15);"],
  "9_scope_beam": ["teaser_106.jpg", [332, 58, 576, 576], ROUND, "lit(1); go(7); M.skip(4); M.touch('look'); M.skip(.2);"],
  "10_scope_sector": ["teaser_108.jpg", [332, 58, 576, 576], ROUND, "lit(1); go(7); M.skip(4); M.touch('look'); M.skip(.45);"],
  "11_glass_opens": ["teaser_122.jpg", [585, 50, 475, 640], TUBE, "M.touch('cell'); M.skip(1.15);"],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), wanted = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
  if (wanted[0] === "--visit") return withChrome(async ({ send, run, open, problems }) => {
    const VK = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }, press = (type, k) => send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0), ...(type === "keyDown" && k === "Enter" && { text: "\r" }), ...(type === "keyDown" && k.length === 1 && { text: k }) }), key = async (k) => { await press("keyDown", k); await press("keyUp", k); };
    await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await open("/nauticrawl-panel/");
    await run("window.waits = []; addEventListener('keydown', (e) => { const t = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => waits.push(Math.round(performance.now() - t)))); }, true); 1");
    const t0 = Date.now(); while (Date.now() - t0 < 300000) {
      const a = JSON.parse(await run("JSON.stringify({ ...WORKS.advice(MUDLARK.G), lamp: 0, at: document.activeElement.id })")); if (a.why === "end") break; if (!a.id) { await sleep(300); continue; }
      const direct = { left: "ArrowLeft", right: "ArrowRight", stride: "ArrowUp", vent: "ArrowDown", knock: "k" }[a.id]; if (direct && !a.at.startsWith("do-lever")) await key(direct); else { for (let i = 0; i < 40 && await run("document.activeElement.id") !== "do-" + a.id; i++) await key("Tab"); await key(a.why === "lever" ? (a.up ? "ArrowUp" : "ArrowDown") : "Enter"); } await sleep(500);
    }
    const w = (await run("waits.join()")).split(",").map(Number).sort((a, b) => a - b); console.log(`${Math.round((Date.now() - t0) / 1000)} s, keys ${w.length}, median ${w[w.length >> 1]} ms, longest ${w.at(-1)} ms;`, await run("document.getElementById('title').textContent + ' / scale ' + MUDLARK.scale"), problems);
    for (let i = 0; i < 60 && await run("WORKS.active(MUDLARK.G) || MUDLARK.V.tremble"); i++) await sleep(1000); const before = await run("MUDLARK.frames"); await sleep(1500); console.log("pictures while nothing moves:", await run("MUDLARK.frames") - before);
  });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height, k) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: k, mobile: false }), shot = async (clip, more) => Buffer.from((await send("Page.captureScreenshot", { ...more, clip: { ...clip, scale: 1 } })).data, "base64");
    for (const [name, [file, crop, area, state]] of Object.entries(LIST)) {
      if (wanted.length && !wanted.some((w) => name.startsWith(w + "_") || name === w)) continue; const wide = area[2] / area[3] > 1.3; await size(1568, 927, wide ? 1 : 1.2); await open("/nauticrawl-panel/");
      const clip = await run(`(() => { ${GO} M.freeze(); ${/ping|beam|sector|opens/.test(name) ? MOTION : ""} ${state} for (const id of ["card", "said"]) document.getElementById(id).style.visibility = "hidden"; M.camera(${JSON.stringify(area)}); document.activeElement.blur(); const r = document.getElementById("stage").getBoundingClientRect(), c = M.cam, a = ${JSON.stringify(area)}; return { x: r.x + c.x + a[0] * c.s, y: r.y + c.y + a[1] * c.s, width: a[2] * c.s, height: a[3] * c.s }; })()`);
      await sleep(250); const ours = await shot(clip, { format: "png" }), ref = fs.readFileSync(path.join(REFS, file)), W = wide ? 1100 : 560, H = Math.round(W * area[3] / area[2]), full = wide ? [W, 2 * H + 8] : [2 * W + 8, H]; await send("Page.navigate", { url: "about:blank" }); await sleep(120); await size(full[0], full[1] + 24, 1);
      await run(`document.documentElement.innerHTML = ${JSON.stringify(`<body style="margin:0;background:#222;color:#ddd;font:13px/24px sans-serif"><div style="display:flex;flex-direction:${wide ? "column" : "row"};gap:8px"><div style="width:${W}px;height:${H}px;overflow:hidden;position:relative"><img id="ref" src="data:image/jpeg;base64,${ref.toString("base64")}" style="position:absolute;transform-origin:0 0"></div><img src="data:image/png;base64,${ours.toString("base64")}" style="width:${W}px;height:${H}px"></div>&nbsp;${wide ? "above" : "left"}: ${file} · ${wide ? "below" : "right"}: MUDLARK</body>`)}; Promise.all([...document.images].map((i) => i.decode())).then(() => { const i = document.getElementById("ref"), c = ${JSON.stringify(crop)} || [0, 0, i.naturalWidth, i.naturalHeight]; i.style.transform = "scale(" + ${W} / c[2] + "," + ${H} / c[3] + ") translate(" + -c[0] + "px," + -c[1] + "px)"; return 1; })`);
      fs.writeFileSync(path.join(OUT, `compare_${name}.jpg`), await shot({ x: 0, y: 0, width: full[0], height: full[1] + 24 }, { format: "jpeg", quality: 86 })); console.log(name);
    }
    if (problems.length) { console.log(problems); process.exitCode = 1; }
  });
})();
