"use strict";
/* node ghostbusters-frozen-empire/capture.js <out-dir> [names]       the glass in the states of the frames, and the pages
   node ghostbusters-frozen-empire/capture.js --visit <out-dir>       a whole evening in real time, by keyboard: how long a key waits until the page has changed
   Needs Chrome. compare/compare.py puts the states next to the frames. */
const fs = require("node:fs"), path = require("node:path");
const visit = process.argv[2] === "--visit", out = path.resolve(process.argv[visit ? 3 : 2] ?? "captures"), only = process.argv.slice(visit ? 4 : 3);
const film = "film: true, still: true, t: 1.3";
const STATES = {
  warm: `COAX.to("warm", 1, {}, { ${film} })`,
  find: `COAX.to("find", 0, { found: 14, win: [5, 5] }, { ${film} })`,
  ball: `COAX.to("ball", 1, { knocks: 2 }, { ${film} })`,
  coax: `COAX.to("coax", 1, { prog: 96, power: 0, want: 0 }, { ${film} })`,
  out: `COAX.to("out", 1, {}, { ${film} })`,
  fright: `COAX.to("fright", 1, { fear: 1 }, { ${film} })`,
  gone: `COAX.to("gone", 1, {}, { ${film} })`,
};
const PAGES = {
  off: "", find: `COAX.to("find", 0, { found: 0, win: [3, 3] })`, ball: `COAX.to("ball", 1, { knocks: 1 })`, coax: `COAX.to("coax", 1, { prog: 55, power: 40, want: 40 }); COAX.advance(.2)`, clock: `COAX.to("coax", 2, { prog: 40, power: 0, want: 0, idle: 3 }); COAX.advance(.2)`, fright: `COAX.to("fright", 0, { power: 80, want: 80, fear: 1 })`,
  out: `COAX.to("out", 0)`, out3: `COAX.to("out", 2)`, home: `COAX.to("home", 1)`, end: `COAX.to("end", 2)`,
};
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
    const save = async (name, clip) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", clip })).data, "base64"));
    const visitPage = async (w, h) => { await size(w, h); await open("/ghostbusters-frozen-empire/"); };
    if (visit) return play({ send, run, visitPage, save, problems });
    await visitPage(2300, 1500); await run("COAX.hold()");
    for (const [name, code] of Object.entries(STATES)) { if (only.length && !only.includes(name)) continue; await run(code); const r = await run(`(() => { const r = document.querySelector(".well").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`); await save("state_" + name, { ...r, scale: 1350 / r.width }); if (name === "coax" || name === "out") await save("case_" + name, { ...await run(`(() => { const r = document.querySelector(".case").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`), scale: .5 }); }
    for (const [w, h, names, tag] of [[1440, 900, Object.keys(PAGES), ""], [360, 740, Object.keys(PAGES), "phone_"], [1280, 720, ["coax", "out3"], "small_"], [820, 1180, ["coax"], "tablet_"], [1920, 1080, ["home"], "wide_"], [800, 360, ["coax"], "side_"]]) {
      if (only.length && !only.includes("pages")) break; await visitPage(w, h); await run("COAX.hold()");
      for (const n of names) { await run(PAGES[n] || "0"); await save(`page_${tag}${n}`); const [side, high] = await run("[document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight]"); if (side > 0 || high > h) console.log(tag + n, "sideways", side, "height", high); }
    }
    console.log("problems", problems);
  });
})();

/* The evening with the keys alone. */
async function play({ send, run, visitPage, save, problems }) {
  await visitPage(1440, 900); const waits = [], late = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms)), CODE = { Enter: 13, Tab: 9, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 }, began = Date.now(), B = (e) => run("COAX.bench." + e);
  const key = async (k) => { const t = performance.now(); for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: CODE[k], text: k === "Enter" && type === "keyDown" ? "\r" : undefined }); await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))"); waits.push(performance.now() - t); if (waits.at(-1) > 450) late.push(`${k} ${Math.round(waits.at(-1))} ms, ${await B("phase")}, draw ${await run("COAX.cost")}`); };
  const phase = async (p) => { for (let i = 0; i < 900; i++) { if (await B("phase") === p) return; await sleep(40); } throw new Error("never " + p); };
  await key("Enter");
  for (let job = 0; job < 3; job++) {
    await phase("find"); await sleep(700);
    while (await B("phase") === "find") { const w = await B("way"); if (!w.length) { await sleep(250); continue; } await key({ left: "ArrowLeft", right: "ArrowRight", lower: "ArrowDown", higher: "ArrowUp" }[w[0]]); await sleep(120); }
    for (let i = 0; i < 3; i++) { await sleep(1100); await key("Enter"); } await phase("coax");
    if (job === 1) { for (let i = 0; i < 25; i++) await key("ArrowUp"); await phase("fright"); await save("visit_fright"); await key("Enter"); await phase("coax"); }
    if (job === 2) { for (let i = 0; i < 8; i++) await key("ArrowUp"); await sleep(1500); await key("Enter"); }
    while (await B("phase") === "coax") { const d = await run("COAX.bench.alone ? 0 : COAX.bench.calm - COAX.bench.want"); if (Math.abs(d) > 4) await key(d > 0 ? "ArrowUp" : "ArrowDown"); else await sleep(150); }
    await phase("out"); await sleep(2600); await save("visit_out" + job); if (job === 1) await key("ArrowDown"); await key("Enter"); await sleep(500); await key("Enter");
  }
  await phase("end"); await sleep(800); await save("visit_end"); waits.sort((a, b) => a - b);
  console.log("seconds", (Date.now() - began) / 1000, "| keys", waits.length, "| wait for the page, ms: middle", Math.round(waits[waits.length >> 1]), "longest", Math.round(waits.at(-1)), "| quality", await run("COAX.quality"), "| pictures", await run("COAX.pictures"), "| above 450 ms:", late);
  await sleep(27000); const n = await run("COAX.pictures"); await sleep(2000); console.log("half a minute later, pictures drawn in 2 s:", await run("COAX.pictures") - n, "| problems", problems);
}
