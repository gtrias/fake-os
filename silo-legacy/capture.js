// Captures of MARGINALIA in headless Chrome:
//   node silo-legacy/capture.js <out-dir> [state …] [--narrow]   the page in each state, 1440 x 900 or 360 x 740
//   node silo-legacy/capture.js <out-dir> --compare              each frame beside the glass of the tribute, 1250 x 850
//   node silo-legacy/capture.js <out-dir> --play                 a whole first visit with real keys and real time
"use strict";
const fs = require("node:fs"), path = require("node:path");
const [out, ...rest] = process.argv.slice(2); if (!out) { console.error("usage: node silo-legacy/capture.js <out-dir> [state …] [--narrow] [--compare] [--play]"); process.exit(2); }
const slip = `W.open(3);`, crossed = `${slip} for (let i = 0; i < 7; i++) W.pin();`, named = `${crossed} W.go("count"); W.count(5);`, counted = `${named} W.run(); W.go("ring");`, set = `${counted} W.spin(-3);`;
const STATES = {
  shelf: "", never: "W.turn(3);", other: "W.open(2);", sheet: slip, found: `${slip} W.pin(); W.pin(); W.pin();`, crossed, first: `${slip} W.leaf(0);`, winter: `${slip} W.leaf(2);`, drawing: `${slip} W.leaf(3);`, stamps: `${slip} W.leaf(4);`,
  empty: `W.go("count");`, count: `${crossed} W.go("count");`, named, run: `${named} W.run();`, ringEmpty: `W.go("ring");`, ring: counted, set, reading: `${set} W.begin(); for (let i = 0; i < 40; i++) W.letterRead();`, done: `${set} W.begin(); W.act("skip");`,
};
const SHOTS = [["shelf", "silo_cypher2.jpg", "shelf"], ["sheet", "silo_cypher1.jpg", "crossed"], ["count", "silo_cypher3.jpg", "run"], ["ring", "silo_cypher4.jpg", "ring"]];
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    const shot = async (name, all) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!all })).data, "base64"));
    const until = async (e, ms = 20000) => { const t = Date.now(); while (!await run(e)) { if (Date.now() - t > ms) throw new Error("never came: " + e); await sleep(40); } };
    const to = async (state) => { await open("/silo-legacy/"); await until("MARGINALIA.ready"); await run(`(() => { const M = MARGINALIA, W = M.W; M.freeze(); ${STATES[state]} M.act(""); W.go(W.S.view); M.settle(); M.layout(); M.settle(); return 1; })()`); };
    if (rest.includes("--compare")) {
      for (const [name, frame, state] of SHOTS) {
        await size(1310, 1060); await to(state);
        const data = await run(`(async () => { const i = new Image(); i.src = "../refs/silo-legacy/${frame}"; await i.decode(); const c = document.createElement("canvas"); c.width = 2512; c.height = 850; const x = c.getContext("2d"); x.fillStyle = "#777"; x.fillRect(0, 0, 2512, 850); x.drawImage(i, 0, 0); x.drawImage(document.getElementById("glass"), 1262, 0, 1250, 850); return c.toDataURL("image/webp", .88); })()`);
        fs.writeFileSync(path.join(out, `compare_${name}.webp`), Buffer.from(data.split(",")[1], "base64")); console.log(name, await run("document.getElementById('glass').width"), ...problems.splice(0));
      }
      return;
    }
    if (rest.includes("--play")) {
      const VK = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowRight: 39 }, key = async (k) => { const v = { key: k, code: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...v, text: k === "Enter" ? "\r" : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...v }); };
      await size(1440, 900); await open("/silo-legacy/"); await until("MARGINALIA.ready"); let n = 0; const t0 = Date.now(), look = () => run("document.getElementById('now').textContent"); let worst = 0;
      const press = async (k) => { const before = await run("MARGINALIA.frames"), t = Date.now(); await key(k); await until(`MARGINALIA.frames > ${before}`); worst = Math.max(worst, Date.now() - t); n++; };
      while (!/open it/.test(await look())) await press("ArrowRight"); await press("Enter"); await sleep(500); await shot("play_sheet"); while (/pin|other letters/.test(await look()) && !/FROM SIX/.test(await look())) await press("Enter"); await sleep(1900); await shot("play_crossed"); await press("Enter");
      while (!/say WREN/.test(await look())) await press("ArrowRight"); await press("Enter"); await sleep(1300); await shot("play_run"); await sleep(1500); await press("Enter"); while (!/makes sense/.test(await look())) await press("ArrowLeft"); await press("Enter"); await sleep(2500); await shot("play_reading"); await until("MARGINALIA.S.done"); await sleep(200); await shot("play_done");
      console.log(await look(), "\nkeys", n, "slowest answer", worst, "ms, seconds", (Date.now() - t0) / 1000, "last picture", await run("MARGINALIA.took"), "heavy", await run("MARGINALIA.heavy"), ...problems); return;
    }
    const narrow = rest.includes("--narrow"), names = rest.filter((r) => !r.startsWith("--")); await size(...(narrow ? [360, 740] : [1440, 900]));
    for (const state of names.length ? names : Object.keys(STATES)) { await to(state); await shot(state + (narrow ? "_360" : ""), narrow); console.log(state, (await run("MARGINALIA.took")).toFixed(0), "ms", ...problems.splice(0)); }
  });
})().catch((e) => { console.error(e); process.exit(1); });
