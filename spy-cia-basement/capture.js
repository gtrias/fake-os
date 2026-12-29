// Captures of HEARSAY in headless Chrome:
//   node spy-cia-basement/capture.js <out-dir> [state …] [--narrow]   the page in each state, 1440 x 900 or 360 x 740
//   node spy-cia-basement/capture.js <out-dir> --compare              each frame beside the screen of the tribute, both 1200 x 675
//   node spy-cia-basement/capture.js <out-dir> --play                 a whole first visit with real keys and real time
"use strict";
const fs = require("node:fs"), path = require("node:path"), [out, ...rest] = process.argv.slice(2);
if (!out) { console.error("usage: node spy-cia-basement/capture.js <out-dir> [state …] [--narrow] [--compare] [--play]"); process.exit(2); }
const drive = `const run = (stop) => { let n = 0; while (w.stage === "walk" && n++ < 9000 && !(stop && stop())) { const p = w.plan; if (p && w.want && !w.striking && !w.stuck && (w.mis || p.call !== w.want || (p.by === "parrot" && p.call !== w.want))) w.call(w.want); H.walk.step(.05); } };`;
const second = `H.act("begin"); run(); H.act("review"); H.skip(2); H.act("next");`;
const STATES = {
  start: "", walk: `H.act("begin"); H.skip(9);`, wrong: `H.act("begin"); H.skip(2); H.act("on"); H.skip(11); H.act("right");`, close: `H.act("begin"); H.turn(); H.skip(3); run(() => w.a === "e3"); H.skip(2);`, cheese: `H.act("begin"); H.skip(27.4);`,
  there: `H.act("begin"); run(); H.skip(.1);`, review: `H.act("begin"); H.skip(12); H.act("left"); H.skip(8); run(); H.act("review"); H.skip(2);`, find: second, found: `${second} H.act("lookup"); H.skip(6);`, parrot: `${second} H.act("lookup"); H.act("skip"); H.act("tomap"); H.skip(2); H.act("begin"); run(() => w.b === "m8"); H.skip(1);`,
  clock: `w.open(2); H.A.look = "found"; H.show("find"); H.show("map"); H.act("begin"); H.skip(11);`, end: `w.done = [0, 1, 2].map((n) => { w.open(n); w.begin(); run(); return w.done[n]; }); H.show("review"); H.skip(2); H.act("finish");`,
};
const SHOTS = [["s1_above", "M_009.jpg", `H.A.bare = true; w.d = 0;`], ["s1_turned", "M_010.jpg", `H.A.bare = true; w.begin(); run(() => w.a === "q3" && w.d > 130); H.A.close = true; H.cam({ x: 668, y: 214, yaw: -45.5 * Math.PI / 180, pitch: 15.6 * Math.PI / 180, high: 545, dim: .62 });`],
  ["s2_far", "M_005.jpg", `${second} H.act("lookup"); H.A.lookT = 1; H.paint();`], ["s2_target", "M_007.jpg", `H.show("find"); H.act("lookup"); H.act("skip");`], ["s2_review", "M_008.jpg", STATES.review]];
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    const shot = async (name, all) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!all })).data, "base64"));
    const until = async (e, ms = 90000) => { const t = Date.now(); while (!await run(e)) { if (Date.now() - t > ms) throw new Error("never came: " + e); await sleep(40); } };
    const to = async (code) => { await open("/spy-cia-basement/"); await until("HEARSAY.ready"); await run(`(() => { const H = HEARSAY, w = H.walk; H.freeze(); H.skip(2); ${drive} ${code} H.paint(); return 1; })()`); };
    if (rest.includes("--compare")) {
      await size(1200, 675); for (const [name, frame, code] of SHOTS) {
        await open("/spy-cia-basement/"); await until("HEARSAY.ready"); await run(`(async () => { document.head.insertAdjacentHTML("beforeend", "<style>.site-bar, #desk { display: none !important } #screen { height: 675px !important; flex: none !important }</style>"); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60)))); })()`);
        const data = await run(`(async () => { const H = HEARSAY, w = H.walk; H.freeze(); H.skip(2); ${drive} ${code} H.paint(); const i = new Image(); await new Promise((r, j) => { i.onload = r; i.onerror = () => j(new Error("no frame ${frame}")); i.src = "../refs/spy-cia-basement/${frame}"; }); const c = document.createElement("canvas"); c.width = 2412; c.height = 675; const g = c.getContext("2d"); g.fillStyle = "#888"; g.fillRect(0, 0, 2412, 675); g.drawImage(i, 0, 0, 1200, 675); g.drawImage(document.getElementById("screen"), 1212, 0, 1200, 675); return c.toDataURL("image/webp", .86); })()`);
        fs.writeFileSync(path.join(out, `compare_${name}.webp`), Buffer.from(data.split(",")[1], "base64")); console.log(name, await run("HEARSAY.took.toFixed(0) + ' ms'"), ...problems.splice(0));
      } return;
    }
    if (rest.includes("--play")) {
      const VK = { Enter: 13, Tab: 9, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 }, OF = { left: "ArrowLeft", right: "ArrowRight", on: "ArrowUp", back: "ArrowDown" }; const slow = []; let worst = 0, n = 0;
      const key = async (q) => { const f = await run("HEARSAY.frames"), t = Date.now(), v = { key: q, code: q, windowsVirtualKeyCode: VK[q] }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...v, text: q === "Enter" ? "\r" : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...v }); await until(`HEARSAY.frames > ${f}`); const took = Date.now() - t; if (took > 300) slow.push([q, await run("HEARSAY.A.view + ' ' + HEARSAY.A.look"), took]); worst = Math.max(worst, took); n++; };
      await size(1440, 900); await open("/spy-cia-basement/"); await until("HEARSAY.ready"); await sleep(1500); const t0 = Date.now(); let most = 0;
      for (let e = 0; e < 3; e++) {
        if (e) { await key("Enter"); await until("HEARSAY.A.look === 'found'"); await shot("play_found" + e); await key("Enter"); await until("HEARSAY.A.grow === 1"); } if (e === 1) await run("HEARSAY.turn()"); await key("Enter");
        for (;;) { const s = await run(`(() => { const w = HEARSAY.walk, p = w.plan; return { stage: w.stage, want: w.want, free: !!p && !w.striking && !w.stuck, call: p?.call, mis: w.mis, took: HEARSAY.took }; })()`); most = Math.max(most, s.took); if (s.stage === "there") break; if (s.free && s.want && (s.mis || s.call !== s.want)) await key(OF[s.want]); else await sleep(150); }
        console.log(await run("JSON.stringify([HEARSAY.walk.said, HEARSAY.walk.done.at(-1).ok, HEARSAY.walk.clock])")); await key("Enter"); await until("HEARSAY.A.grow === 1"); await shot("play_review" + e); await key("Enter");
      }
      console.log(await run("document.getElementById('now').textContent"), "\nkeys", n, "slowest answer", worst, "ms, answers above 300 ms", JSON.stringify(slow), "slowest picture", most.toFixed(0), "ms, seconds", (Date.now() - t0) / 1000, "quality", await run("HEARSAY.quality"), "problems", problems); return;
    }
    const thin = rest.includes("--narrow"), names = rest.filter((r) => !r.startsWith("--")); await size(...(thin ? [360, 740] : [1440, 900]));
    for (const s of names.length ? names : Object.keys(STATES)) { await to(STATES[s]); await shot(s + (thin ? "_360" : ""), thin); console.log(s, (await run("HEARSAY.took")).toFixed(0), "ms", ...problems.splice(0)); }
  });
})().catch((e) => { console.error(e); process.exit(1); });
