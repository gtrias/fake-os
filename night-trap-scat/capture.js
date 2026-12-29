"use strict";
/* node night-trap-scat/capture.js [name …]     captures of the final tribute beside the reference pictures, in compare/. Needs Chrome and refs/night-trap-scat/.
   node night-trap-scat/capture.js --page <out-dir>   whole pages: 1440, 360, album
   node night-trap-scat/capture.js --visit      a real evening by keyboard, with the page's own clock: how long a key waits for its picture */
const fs = require("node:fs"), path = require("node:path"), ROOT = path.join(__dirname, ".."), REFS = path.join(ROOT, "refs/night-trap-scat"), OUT = path.join(__dirname, "compare");
const ALL = [0, 0, 1280, 720], NEAR = [31, 17.4, 1218, 685], GO = "M.press.start(); M.press.look(LOOK); const G = M.G; G.filter = PARTY.lampAt(T); M.to(T); G.kept = new Map(PARTY.MOMENTS.slice(0, N).map((m) => [m, 0])); M.draw();", go = (look, t, n = 0) => GO.replace("LOOK", look).replaceAll("T)", t + ")").replace("0, N", "0, " + n);
/* reference, its crop, our place in it (in points of the console), the state */
const LIST = {
  "1_console_quiet": ["ss2.jpg", null, ALL, go(2, 136.3, 7)],
  "2_console_plum": ["ss8.jpg", null, ALL, go(3, 91.4, 5) + " G.t = 91.1; M.draw();"],
  "3_console_mint": ["ss9.jpg", null, ALL, go(7, 146.3, 8)],
  "4_link_lost": ["ss0.jpg", null, ALL, go(4, 199, 9) + " G.filter = 0; const b = PARTY.bar; PARTY.bar = () => [0, 0, .15, .4, .67, .91, 1, .91, .67]; M.draw(); PARTY.bar = b;"],
  "5_on_hold": ["wlp_0780.jpg", null, NEAR, go(3, 131, 9) + " M.press.pause(); M.draw();"],
  "6_snow": ["wlp_1560.jpg", null, NEAR, go(3, 197, 9)],
  "7_strip": ["ss8.jpg", [330, 545, 630, 112], [330, 545, 630, 112], go(3, 91.4, 5) + " G.t = 91.1; M.draw();"],
  "8_plan": ["ss8.jpg", [975, 270, 180, 130], [975, 270, 180, 130], go(3, 90, 5)],
  "9_plate_1992": ["wp_1992.png", null, null, go(1, 33, 1)],
  "10_plate_lounge": ["wlm_0600.jpg", null, null, go(3, 153, 7)],
};
const press = (send) => { const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, " ": 32 }, one = (type, k) => send("Input.dispatchKeyEvent", { type, key: k, code: k === " " ? "Space" : k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0), ...(type === "keyDown" && k === "Enter" && { text: "\r" }), ...(type === "keyDown" && k.length === 1 && { text: k }) }); return async (k) => { await one("keyDown", k); await one("keyUp", k); }; };
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), wanted = process.argv.slice(2);
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height, k = 1, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: k, mobile }), shot = async (clip, more) => Buffer.from((await send("Page.captureScreenshot", { ...more, ...(clip && { clip: { ...clip, scale: 1 } }) })).data, "base64"), key = press(send);
    if (wanted[0] === "--visit") {
      await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await size(1440, 900); await open("/night-trap-scat/"); await run("window.waits = []; addEventListener('keydown', (e) => { const t = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => waits.push(Math.round(performance.now() - t)))); }, true); 1"); const t0 = Date.now(); await key("Enter");
      while (Date.now() - t0 < 400000) { const a = JSON.parse(await run("JSON.stringify({ ...PARTY.advice(WALLFLOWER.G), m: 0 })")); if (a.do === "again") break; if (a.do === "look") await key(String(a.room + 1)); else if (a.do === "turn") await key("c"); else if (a.do === "shoot") await key(" "); await sleep(a.do === "wait" ? 350 : 120); }
      const w = (await run("waits.join()")).split(",").map(Number).sort((a, b) => a - b); await sleep(3500); console.log(`${Math.round((Date.now() - t0) / 1000)} s, keys ${w.length}, median ${w[w.length >> 1]} ms, longest ${w.at(-1)} ms;`, await run("document.getElementById('pages').textContent + ' / ' + document.activeElement.id + ' / quality ' + WALLFLOWER.quality.toFixed(2) + ', pictures ' + WALLFLOWER.frames"), problems); const n = await run("WALLFLOWER.frames"); await sleep(1200); console.log("pictures while nothing moves:", await run("WALLFLOWER.frames") - n); return;
    }
    if (wanted[0] === "--page") {
      const dir = path.resolve(wanted[1]); fs.mkdirSync(dir, { recursive: true }); const play = "const M = WALLFLOWER, P = PARTY; M.freeze(); M.full(); M.press.start(); let n = 0; while (M.G.phase !== 'end' && n++ < 5000) { const a = P.advice(M.G); if (a.do === 'look') M.press.look(a.room); else if (a.do === 'turn') M.press.turn(); else if (a.do === 'shoot' && n % 5) M.press.shoot(); M.G.phase === 'run' && P.step(M.G, .25); M.G.phase !== 'run' && P.step(M.G, .25); } M.skip(2.5, .5);";
      for (const [name, w, h, js] of [["page_begin", 1440, 900, "WALLFLOWER.full(); WALLFLOWER.draw();"], ["page_now", 1440, 900, "const M = WALLFLOWER; M.freeze(); M.full(); " + go(3, 93, 5)], ["page_1280", 1280, 720, "const M = WALLFLOWER; M.freeze(); M.full(); " + go(7, 193, 5)], ["page_plate", 1440, 900, "const M = WALLFLOWER; M.freeze(); M.look('plate'); " + go(7, 193, 5)], ["phone_begin", 360, 740, ""], ["phone_now", 360, 740, "const M = WALLFLOWER; M.freeze(); M.full(); " + go(1, 33, 1)], ["phone_plate", 360, 740, "const M = WALLFLOWER; M.freeze(); M.look('plate'); " + go(1, 33, 1)], ["album", 1440, 900, play], ["phone_album", 360, 740, play]]) { if (wanted.length > 2 && !wanted.includes(name)) continue; await size(w, h, 1, w < 700); await open("/night-trap-scat/"); await run(`(async () => { ${js} while (document.querySelector("#cards canvas:not([data-done])")) await new Promise((r) => setTimeout(r, 50)); })()`); await sleep(200); fs.writeFileSync(path.join(dir, name + ".png"), await shot(null, { format: "png" })); console.log(name); }
      if (problems.length) { console.log(problems); process.exitCode = 1; } return;
    }
    fs.mkdirSync(OUT, { recursive: true });
    for (const [name, [file, crop, area, state]] of Object.entries(LIST)) {
      if (wanted.length && !wanted.some((w) => name.startsWith(w + "_") || name === w)) continue; const plate = !area; await size(plate ? 1280 : 1600, plate ? 860 : 1100); await open("/night-trap-scat/");
      const clip = await run(`(() => { const M = WALLFLOWER; M.freeze(); M.full(); ${plate ? "M.look('plate');" : ""} document.getElementById("stage").classList.remove("loose"); ${state} document.activeElement.blur(); const r = document.getElementById("screen").getBoundingClientRect(), a = ${JSON.stringify(area)} || [0, 0, 256, 224], s = M.scale; return { x: r.x + a[0] * s, y: r.y + a[1] * s, width: a[2] * s, height: a[3] * s }; })()`);
      const ours = await shot(clip, { format: "png" }), ref = fs.readFileSync(path.join(REFS, file)), ratio = clip.height / clip.width, side = ratio > .7, W = side ? 640 : 1100, H = Math.round(W * ratio), full = side ? [2 * W + 8, H] : [W, 2 * H + 8]; await send("Page.navigate", { url: "about:blank" }); await sleep(100); await size(full[0], full[1] + 24);
      await run(`document.documentElement.innerHTML = ${JSON.stringify(`<body style="margin:0;background:#222;color:#ddd;font:13px/24px sans-serif"><div style="display:flex;flex-direction:${side ? "row" : "column"};gap:8px"><div style="width:${W}px;height:${H}px;overflow:hidden;position:relative"><img id="ref" src="data:image/${file.endsWith("png") ? "png" : "jpeg"};base64,${ref.toString("base64")}" style="position:absolute;transform-origin:0 0;${plate ? "image-rendering:pixelated" : ""}"></div><img src="data:image/png;base64,${ours.toString("base64")}" style="width:${W}px;height:${H}px"></div>&nbsp;${side ? "left" : "above"}: ${file} · ${side ? "right" : "below"}: WALLFLOWER</body>`)}; Promise.all([...document.images].map((i) => i.decode())).then(() => { const i = document.getElementById("ref"), c = ${JSON.stringify(crop)} || [0, 0, i.naturalWidth, i.naturalHeight], k = ${W} / c[2]; i.style.transform = "scale(" + k + "," + ${H} / c[3] + ") translate(" + -c[0] + "px," + -c[1] + "px)"; return 1; })`);
      await sleep(80); fs.writeFileSync(path.join(OUT, `compare_${name}.jpg`), await shot({ x: 0, y: 0, width: full[0], height: full[1] + 24 }, { format: "jpeg", quality: 86 })); console.log(name);
    }
    if (problems.length) { console.log(problems); process.exitCode = 1; }
  });
})();
