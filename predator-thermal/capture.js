"use strict";
/* Captures of WARMER in headless Chrome: node predator-thermal/capture.js <out-dir> [state …]   the states of the comparisons and the pages
   node predator-thermal/capture.js --play <out-dir>   a whole visit with real keys in real time, without the hooks */
const fs = require("node:fs"), path = require("node:path"), play = process.argv[2] === "--play", [out, ...wanted] = process.argv.slice(play ? 3 : 2), URL = "/predator-thermal/";
if (!out) { console.error("usage: node capture.js [--play] <out-dir> [state …]"); process.exit(2); }
const at = (id, aim, more = "") => `g.stage = "look"; g.view = "eyes"; g.lid = g.lidTo = 1; g.az = g.to.az = g.at.${id}.az; g.el = g.to.el = ${aim === undefined ? 0 : `g.at.${id}.el`}; ${aim === undefined ? "" : `g.aim = { t: ${aim}, id: "${id}" };`} ${more}`;
const shot = (kind, who, t, more = "") => `g.stage = "${kind === "supper" ? "supper" : "close"}"; g.view = "eyes"; g.lid = g.lidTo = 1; g.found = ${JSON.stringify(who)}; g.shot = { kind: "${kind}", who: ${JSON.stringify(who)}, t: ${t}, turn: 0, to: 0 }; ${more}`;
/* the stage alone, in the shape of the film picture (1.85) */
const PICTURE = {
  "s1-face": shot("face", ["osk"], 1), "s1-side": shot("face", ["tibor"], 1, "g.shot.turn = g.shot.to = 1.02;"), "s1-pair": shot("pair", ["hanne", "osk"], 2), "s1-faces": shot("faces", ["hanne", "osk"], 2), "s1-no-heat": at("sedge"), "s1-mud": shot("mud", ["sedge"], 1, "g.wipe = .55; g.az = 297;"), "s1-forest": at("tibor"),
  "s2-first": at("hanne", .4), "s2-four": at("hanne", .98), "s2-closed": at("hanne", 1.24), "s2-line": at("hanne", 1.62),
  "s3-shut": "", "s3-open": "g.lid = g.lidTo = 1;", "s3-lit": "g.stage = 'press'; g.lid = g.lidTo = 1;", "s3-near": "g.stage = 'count'; g.lid = g.lidTo = 1; g.count = 4.6;",
};
const PAGE = { "page-start": "", "page-look": at("osk"), "page-supper": shot("supper", ["osk", "hanne", "tibor", "sedge"], 2, "g.calls = 5;"), "small-start": "", "small-lit": PICTURE["s3-lit"], "small-look": at("osk"), "small-face": PICTURE["s1-face"], "small-supper": shot("supper", ["osk", "hanne", "tibor", "sedge"], 2, "g.calls = 5;") };

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const save = async (id, clip) => fs.writeFileSync(path.join(out, id + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, ...(clip ? { clip } : {}) })).data, "base64"));
    const size = (width, height, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    if (play) {
      const VK = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowRight: 39 }, down = (k) => send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: VK[k], text: k === "Enter" ? "\r" : undefined }), up = (k) => send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: VK[k] });
      const see = () => run(`(() => { const t = (i) => document.getElementById(i).textContent, a = document.activeElement; return { goal: t("goal"), note: t("note"), act: t("do"), on: a.id, lines: WARMER.lines, running: WARMER.running, marks: [...document.querySelectorAll("#friends button")].map((b) => [b.querySelectorAll(".lit").length, b.classList.contains("here")]) }; })()`);
      await size(1280, 800); await open(URL); const t0 = Date.now(); let last = "", n = 0;
      const enter = async () => { await down("Enter"); await up("Enter"); await sleep(250); }, turn = async (k, ms) => { await down(k); await sleep(ms); await up(k); await sleep(450); };
      for (; Date.now() - t0 < 240e3;) {
        const v = await see(); if (v.goal + v.note !== last) { last = v.goal + v.note; console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), v.goal, "|", v.note, "|", v.act, v.marks.map((m) => m[0]).join(""), v.lines, v.on); await save("play-" + String(n++).padStart(2, "0")); }
        if (/Supper/.test(v.goal)) break; if (/^Pointing/.test(v.act) || /shut/.test(v.goal)) { await sleep(300); continue; }
        if (!/^Point/.test(v.act)) { await sleep(700); await enter(); continue; }
        /* as a visitor: turn while no window is full; stop at the friend who is not here yet */
        if (v.marks.some(([m, here]) => m === 6 && !here)) { await enter(); continue; } await turn("ArrowRight", v.marks.some(([m, here]) => m === 5 && !here) ? 30 : 160);
      }
      await sleep(16e3); console.log("still after 16 s without a visitor:", !(await see()).running); if (problems.length) { console.log(...problems); process.exitCode = 1; } return;
    }
    const every = { ...PICTURE, ...PAGE };
    for (const id of wanted.length ? wanted : Object.keys(every)) {
      const whole = id in PAGE, small = id.startsWith("small-"); await size(small ? 360 : 1440, small ? 740 : 900, small); await open(URL); await run("WARMER.ready"); if (!whole) { const rest = await run("innerHeight - document.getElementById('stage').getBoundingClientRect().height"); await size(1440, Math.round(1440 / 1.85 + rest)); }
      await run(`(async () => { WARMER.hold(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); WARMER.sharp(250); WARMER.run((g) => { ${every[id]} }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); })()`);
      const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) { console.log(id, "sideways", over); process.exitCode = 1; }
      const box = await run(whole ? "({ x: 0, y: 0, width: innerWidth, height: Math.max(innerHeight, document.documentElement.scrollHeight), scale: 1 })" : "(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 }; })()"); await save(id, box); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
