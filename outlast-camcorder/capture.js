"use strict";
/* Captures of HUSHWING in headless Chrome: node outlast-camcorder/capture.js <out-dir> [state …]
   --play <out-dir>: a whole visit with real keys and real time, without the hooks (some minutes on a busy machine). */
const fs = require("node:fs"), path = require("node:path"), play = process.argv[2] === "--play", [out, ...wanted] = process.argv.slice(play ? 3 : 2), URL = "/outlast-camcorder/";
if (!out) { console.error("usage: node capture.js [--play] <out-dir> [state …]"); process.exit(2); }
const at = (az, el, zoom) => `Object.assign(g.to, { az: ${az}, el: ${el}, zoom: ${zoom} });`, up = "g.up = true; g.still = 5;", all = "for (const id of NIGHT.ORDER) if (id !== 'otters') g.found[id] = { at: 40, night: 1 };";
/* what is changed in the rules, then the seconds that pass; the picture is as large as a capture of the game */
const PICTURE = {
  "mill": [up + "g.rec = 11.5; g.lamp = true; g.spare = 1; g.cell = .93;" + at(-24, 2.5, .0), 2], "far-side": [up + "g.rec = 62; g.lamp = true; g.spare = 1; g.cell = .5;" + at(14, -2, .1), 2.9], "owl": [up + "g.rec = 18.5; g.lamp = true; g.cell = .8;" + at(-28.7, 11.3, .8), 1.6], "hedgehog": [up + "g.rec = 30; g.curl = 0; g.lamp = true; g.cell = .6;" + at(-49, -15.8, .62), 1.2],
  "deer": [up + "g.rec = 29.6; g.cell = .5;" + at(41, -3.2, .8), 1.5], "glow": [up + "g.rec = 90; g.cell = .5;" + at(58.5, -7.5, .24), 1.5], "otters": [up + "g.rec = 120; g.lamp = true; g.aboard = 12; g.cell = .4; g.spare = 1;" + at(20.6, -11.6, .42), 2.2], "moon": [up + "g.rec = 4; g.lamp = true; g.spare = 1; g.cell = .93;" + at(0, 7, .0), 1], "moonlight": [up + "g.rec = 3;" + at(-14, 2, 0), 1.5], "dark": [up + "g.rec = 20.2; g.lamp = true; g.spare = 1; g.cell = .86;" + at(-3, 23, .92), 1]
};
const STAGE = { "camera": ["", 0] };
const PAGE = { "page-start": ["", 0], "page-finder": PICTURE.mill, "page-otters": [all + PICTURE.otters[0], 2], "page-end": ["", 0], "small-start": ["", 0], "small-finder": PICTURE.mill, "small-otters": PICTURE.otters, "small-glow": PICTURE.glow, "small-end": ["", 0] };
const END = "for (const [id, z, lamp] of [['owl', .8, 1], ['hedgehog', .6, 1], ['deer', .75, 0], ['glow', .4, 0], ['otters', .4, 1]]) { S.run((g) => { g.up = true; g.curl = 0; g.adapt = 1; g.cell = 1; g.rec += 20; while (NIGHT.moon(g) < .9) g.rec += .5; g.lamp = !!lamp; g.still = 5; g.aboard = 12; Object.assign(g.to, { az: NIGHT.LIVES[id].az, el: NIGHT.LIVES[id].el, zoom: z }); g.hold = .5; g.on = id; }); S.step(3); } S.act();";

async function visit({ send, run, open, problems }, sleep) {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open(URL); const t0 = Date.now(), VK = { Enter: 13, Tab: 9 };
  const see = () => run(`(() => { const g = HUSHWING.g, t = (i) => document.getElementById(i).textContent; return { goal: t("goal"), note: t("note"), act: t("do"), hear: t("hear"), focus: document.activeElement.id, found: Object.keys(g.found).length, over: g.over, next: NIGHT.left(g)[0], inside: NIGHT.left(g)[0] && NIGHT.inside(g, NIGHT.left(g)[0]), zoom: g.zoom, lamp: g.lamp, cell: g.cell, spare: g.spare, rec: g.rec, aboard: g.aboard, fine: HUSHWING.fine }; })()`);
  const key = async (k, ms = 40) => { const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await sleep(ms); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
  const log = (s) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6) + " s", s.rec.toFixed(1), s.goal, "|", s.note, "|", s.act, "| focus:", s.focus, "| battery", s.cell.toFixed(2), s.spare, "| scale", s.fine.toFixed(2)), shot = async (id) => { const r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(out, `play-${id}.png`), Buffer.from(r.data, "base64")); };
  await sleep(1500); await key("Enter"); await sleep(1200); let s = await see(), found = 0; log(s); await shot("up");
  for (let i = 0; i < 220 && !s.over; i++) {   /* only what the page says is done */
    if (s.act.startsWith("Change") || s.act.startsWith("Come back")) await key("Enter"); else if (/Zoom in/.test(s.note)) await key("+", 350); else if (/need(s)? the night view|: night view|Night view, now/.test(s.note) && !s.lamp) await key("Enter"); else if (/night view off|weaker than your lamp/i.test(s.note) && s.lamp) await key("Enter"); else if (!s.inside && !/frame\.$|Filming/.test(s.note)) await key("h"); else if (/Nobody in the frame|Moonlight/.test(s.note)) await key("h");
    await sleep(900); s = await see(); log(s); if (s.found > found) { found = s.found; await shot(String(found)); }
  }
  await key("Enter"); await sleep(400); log(await see()); await shot("end"); console.log(problems);
}

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    const { send, run, open, problems } = kit; await send("Emulation.setFocusEmulationEnabled", { enabled: true }); if (play) return visit(kit, sleep); const every = { ...PICTURE, ...STAGE, ...PAGE };
    for (const id of wanted.length ? Object.keys(every).filter((k) => wanted.some((x) => x === k || (x.endsWith("*") && k.startsWith(x.slice(0, -1))))) : Object.keys(every)) {
      const whole = id in PAGE, small = id.startsWith("small-"), [rules, s] = every[id]; await send("Emulation.setDeviceMetricsOverride", { width: small ? 360 : whole ? 1280 : 2048, height: small ? 740 : whole ? 800 : 1257, deviceScaleFactor: small ? 2 : 1, mobile: small });
      await open(URL); for (let i = 0; i < 900 && !await run("HUSHWING.loaded"); i++) await sleep(100);
      await run(`(async () => { const S = HUSHWING; S.hold(); S.render(); if (${!whole}) S.sharp(1.6); ${id.endsWith("-end") ? END : `S.run((g) => { ${rules} }); ${s ? `S.step(${s});` : ""}`} ${whole ? "" : "document.activeElement.blur();"} await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); })()`); const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(id, "sideways", over);
      const box = whole ? null : await run(`(() => { const r = document.getElementById("${id in STAGE ? "stage" : "picture"}").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 }; })()`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, ...(box ? { clip: box } : small ? { clip: { x: 0, y: 0, width: 360, height: await run("document.documentElement.scrollHeight"), scale: 1 } } : {}) }); fs.writeFileSync(path.join(out, id + ".png"), Buffer.from(shot.data, "base64")); if (box) console.log(id, box.width, box.height); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
