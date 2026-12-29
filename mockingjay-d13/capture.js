"use strict";
/* node mockingjay-d13/capture.js [name …]
   Puts captures of the final tribute under the corrected reference pictures, in compare/. Needs Chrome and refs/mockingjay-d13/.
   node mockingjay-d13/capture.js --visit     a real night by keyboard, with the page's own clock: how long a key waits for its picture */
const fs = require("node:fs"), path = require("node:path"), ROOT = path.join(__dirname, ".."), REFS = path.join(ROOT, "refs/mockingjay-d13"), OUT = path.join(__dirname, "compare");
const known = (n) => `G.phase = "watch"; G.t = 60; ${JSON.stringify(n)}.forEach((k, i) => { const p = G.parties.find((o) => o.id === "p" + (i + 1)); if (k) Object.assign(p, { state: "known", guess: k }); });`;
/* name: [picture, its crop [x, y, w, h], canvas, crop of ours in the measures of that screen, state, size of the page] */
const SCOPE = [1566, 1060], LIST = {
  "1_scope_film": ["mj1_14_flat.jpg", [0, 0, 1584, 936], "scope", [60, 60, 880, 520], `${known([4, 4, 3, 5, 1, 3, 2])} V.time = 1.2;`, [1566, 1500]],
  "2_scope_set": ["still10_flat.jpg", [19, 4, 1555, 567], "scope", [-76, 303, 1152, 420], `T.theme("set"); ${known([5, 3, 4, 3, 1, 0, 2])} V.sel = "p7"; V.shown = 2;`, SCOPE],
  "3_listen_set": ["still12_flat.jpg", [44, 12, 1498, 516], "scope", [-76, 259, 1152, 397], `T.theme("set"); G.phase = "watch"; const p = G.parties[0]; p.state = "heard"; T.choose("p7"); T.listen(); V.listen.tilt = 2.2;`, SCOPE],
  "4_desk_wheel": ["mj1_15_flat.jpg", [0, 0, 1333, 1000], "wheel", [0, 0, 1333, 1000], "G.phase = 'watch'; T.show('desk');", [1440, 900]],
  "5_desk_levels": ["mj1_09_flat.jpg", [70, 0, 1230, 960], "levels", [160, 112, 1230, 960], "G.phase = 'watch'; Object.assign(G.parties[1], { state: 'lock', door: 1 }); G.beds = { 1: 3, 2: 2, 3: 5 }; T.show('desk');", [1440, 900]],
  "6_plan": ["mj1_08_flat.jpg", [0, 0, 1180, 780], "plan", [0, 0, 1180, 780], "G.phase = 'watch'; V.hall = 2; T.show('plan');", [1440, 1040]],
  "7_fans": ["still15.jpg", [0, 0, 1920, 800], "fans", [0, 48, 1568, 653], "G.phase = 'watch'; G.shares = 0; T.show('fans');", [1900, 900]],
  "8_iced_tunnel": ["still13.jpg", [251, 0, 1445, 760], "ice", [0, 0, 1180, 620], "G.phase = 'watch'; G.t = 90; G.ice['b-d'] = 1; T.show('fans');", [1900, 900]],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), wanted = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
  if (wanted[0] === "--visit") return withChrome(async ({ send, run, open, problems }) => {
    const VK = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowRight: 39 }, press = (type, k) => send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: VK[k] ?? k.charCodeAt(0), ...(type === "keyDown" && k === "Enter" && { text: "\r" }), ...(type === "keyDown" && k.length === 1 && { text: k }) }), key = async (k, hold = 0) => { await press("keyDown", k); if (hold) await sleep(hold); await press("keyUp", k); };
    await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await open("/mockingjay-d13/");
    await run(`window.waits = []; addEventListener("keydown", (e) => { const t = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => waits.push(Math.round(performance.now() - t)))); }, true); 1`); await key("Tab"); await key("Enter");
    const t0 = Date.now(); let n = 0; while (Date.now() - t0 < 420000) { const s = JSON.parse(await run(`(() => { const T = HOLDFAST, p = T.G.parties.find((o) => o.id === T.V.sel); return JSON.stringify({ phase: T.G.phase, listen: T.V.listen && T.V.listen.level, open: Boolean(T.V.listen), tilt: T.V.listen && T.V.listen.tilt, n: p && p.n, want: p && p.want, state: p && p.state, off: document.querySelector("#options button").getAttribute("aria-disabled") }); })()`)); if (s.phase === "end") break; if (s.open && !s.listen) await key(s.tilt > 0 ? "ArrowLeft" : "ArrowRight", 500); else if (s.open) await key(String(s.n)); else if (s.state === "lock") await key(String(s.want)); else if (!s.off) await key("Enter"); await sleep(700); if (++n % 30 === 0) console.log(await run("`${Math.round(HOLDFAST.G.t)} s, home ${NIGHT.home(HOLDFAST.G)}, pictures ${HOLDFAST.frames}, scale ${HOLDFAST.scale}`")); }
    const w = (await run("waits.join()")).split(",").map(Number).sort((a, b) => a - b); console.log("keys", w.length, "median", w[w.length >> 1], "ms, longest", w.at(-1), "ms;", await run("document.getElementById('goal').textContent + ' ' + document.getElementById('note').textContent"), problems);
    const before = await run("HOLDFAST.frames"); await sleep(1500); console.log("pictures while nothing moves:", await run("HOLDFAST.frames") - before);
  });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height, k) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: k, mobile: false }), shot = async (clip, more) => Buffer.from((await send("Page.captureScreenshot", { ...more, clip: { ...clip, scale: 1 } })).data, "base64");
    for (const [name, [file, crop, id, area, state, page]] of Object.entries(LIST)) {
      if (wanted.length && !wanted.some((w) => name.startsWith(w + "_") || name === w)) continue; await size(...page, 1.5); await open("/mockingjay-d13/");
      const clip = await run(`(() => { const T = HOLDFAST, G = T.G, V = T.V, [x, y, w, h] = ${JSON.stringify(area)}; T.freeze(); document.body.classList.add("flat"); ${state} T.paint(); const c = document.getElementById("${id}"), r = c.getBoundingClientRect(); if ("${id}" === "scope") { const f = T.scopeState().f, [a, b] = SCOPE.at(f, [x, y]); return { x: r.x + a, y: r.y + b, width: w * f.s, height: h * f.s }; } const s = r.width / WALLS.SIZE["${id}"][0]; return { x: r.x + x * s, y: r.y + y * s, width: w * s, height: h * s }; })()`);
      await sleep(400); const ours = await shot(clip, { format: "png" }), ref = fs.readFileSync(path.join(REFS, file)), over = crop[2] / crop[3] > 1.45, W = over ? 1200 : 760, hr = W * crop[3] / crop[2], ho = W * clip.height / clip.width, k = W / crop[2], full = [over ? W : 2 * W + 8, Math.round(over ? hr + ho + 8 : Math.max(hr, ho))]; await send("Page.navigate", { url: "about:blank" }); await sleep(120); await size(full[0], full[1] + 24, 1);
      await run(`document.documentElement.innerHTML = ${JSON.stringify(`<body style="margin:0;background:#222;color:#ddd;font:13px/24px sans-serif"><div style="display:flex;flex-direction:${over ? "column" : "row"};gap:8px"><div style="width:${W}px;height:${hr}px;overflow:hidden;position:relative"><img src="data:image/jpeg;base64,${ref.toString("base64")}" style="position:absolute;transform-origin:0 0;transform:scale(${k}) translate(${-crop[0]}px,${-crop[1]}px)"></div><img src="data:image/png;base64,${ours.toString("base64")}" style="width:${W}px;height:${ho}px"></div>&nbsp;${over ? "above" : "left"}: ${file} · ${over ? "below" : "right"}: HOLDFAST</body>`)}; Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`);
      fs.writeFileSync(path.join(OUT, `compare_${name}.jpg`), await shot({ x: 0, y: 0, width: full[0], height: full[1] + 24 }, { format: "jpeg", quality: 86 })); console.log(name);
    }
    if (problems.length) { console.log(problems); process.exitCode = 1; }
  });
})();
