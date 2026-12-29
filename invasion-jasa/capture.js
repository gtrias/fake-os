// Captures of PLUMELINE in headless Chrome:
//   node invasion-jasa/capture.js <out-dir> [state …] [--narrow]   the page in each state, 1440 x 900 or 360 x 740
//   node invasion-jasa/capture.js <out-dir> --compare              each frame beside the screen of the tribute
//   node invasion-jasa/capture.js <out-dir> --play                 a whole first visit with real keys and real time
"use strict";
const fs = require("node:fs"), path = require("node:path");
const [out, ...rest] = process.argv.slice(2); if (!out) { console.error("usage: node invasion-jasa/capture.js <out-dir> [state …] [--narrow] [--compare] [--play]"); process.exit(2); }
const polls = `A("begin"); [1, 3, 2, 4, 0].forEach((i) => A("order" + i));`, lift = `${polls} A("count"); M.skip(10);`, sep = `${lift} M.skip(19); A("call");`, up = `${sep} M.skip(26); A("call"); M.skip(5);`, plot = `${up} A("plot"); M.skip(1.3);`, level = `A("up"); A("up"); A("up"); A("burn"); M.skip(3);`, orbit = `${plot} ${level} A("down"); A("down"); A("burn"); M.skip(3);`, dish = `${orbit} A("track");`, tuned = `${dish} A("dish2"); M.skip(3); for (let i = 0; i < 4; i++) A("right");`, talk = `${tuned} A("hail"); M.settle();`;
const STATES = { start: "", poll: `A("begin");`, wrong: `A("begin"); A("order0");`, near: `A("begin"); M.closer(WALL.RIGHT);`, left: `${polls} M.closer(WALL.LEFT);`, ready: polls, ignite: `${polls} A("count"); M.skip(9);`, pad: `${polls} A("count"); M.skip(9.6); M.closer(WALL.MID);`, rise: `${lift} M.skip(2.2);`, flight: `${lift} M.skip(16);`, sep: `${sep} M.skip(1);`, stage: `${sep} M.skip(26); A("call"); M.skip(1.5); M.closer(WALL.MID);`, plot, level: `${plot} ${level}`, orbit, dish, tune: `${dish} A("dish2"); M.skip(3);`, tuned, talk, done: `${talk} A("reply2"); M.settle();`, film: `${talk} A("reply0"); A("film"); M.skip(3);`, station: `${talk} A("reply0"); F.film(2); A(""); M.skip(3);`, mug: `${talk} A("reply0"); F.film(1); A(""); M.skip(3);`, night: `${talk} A("reply0"); F.film(3); A(""); M.skip(4.4);`, idleplot: `F.go("plot"); A("");`, idlelink: `F.go("link"); A("");` };
// name, frame, state, the part of the screen, where it is in the frame: a list of source rectangle or, for the console, its four corners
const SHOTS = [["wall-pad", "INVASION-Final-JASA-7.jpg", `${polls} A("count"); M.skip(9.7);`, [0, 0, 1920, 497]], ["wall-flight", "INVASION-Final-JASA-11.jpg", `${lift} M.skip(19.5); S.clock = 39; M.paint();`, [0, 0, 1920, 497]], ["track", "INVASION-Bullpen-02.gif", dish, [0, 0, 1512, 1134]], ["plot", "INVASION-Bullpen-00.gif", `F.go("plot"); A("");`, [0, 0, 1512, 1134]], ["link", "INVASION-Final-JASA-12.jpg", talk, [84, 0, 1034, 1090]]];
// The console was filmed at an angle: from the straight picture to the frame, found from the four corners of its player pane.
const TILT = [0.95099659, -0.24498858, 343.15467921, 0.10062528, 0.80573373, -46.05574494, -1.939e-05, -0.00011927, 1.0];
const WARP = `const a = PEN.canvas(i.width, i.height), p = a.getContext("2d"); p.drawImage(i, 0, 0); const src = p.getImageData(0, 0, a.width, a.height).data, o = g.createImageData(W, H), t = ${JSON.stringify(TILT)}; for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) { const X = u + 84, d = t[6] * X + t[7] * v + 1, fx = (t[0] * X + t[1] * v + t[2]) / d, fy = (t[3] * X + t[4] * v + t[5]) / d, e = (v * W + u) * 4; o.data[e + 3] = 255; if (fx < 0 || fy < 0 || fx >= a.width - 1 || fy >= a.height - 1) continue; const x0 = fx | 0, y0 = fy | 0, r = fx - x0, s = fy - y0, j = (y0 * a.width + x0) * 4, n = a.width * 4; for (let c = 0; c < 3; c++) o.data[e + c] = (src[j + c] * (1 - r) + src[j + 4 + c] * r) * (1 - s) + (src[j + n + c] * (1 - r) + src[j + n + 4 + c] * r) * s; } g.putImageData(o, 0, 0);`;
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height, dots = 1) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dots, mobile: width < 600 });
    const shot = async (name, all) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!all })).data, "base64"));
    const until = async (e, ms = 40000) => { const t = Date.now(); while (!await run(e)) { if (Date.now() - t > ms) throw new Error("never came: " + e); await sleep(40); } };
    const to = async (code) => { await open("/invasion-jasa/"); await until("PLUMELINE.ready"); await run(`(() => { const M = PLUMELINE, F = M.F, S = M.S, A = M.act; M.freeze(); ${code} return 1; })()`); };
    if (rest.includes("--compare")) {
      for (const [name, frame, code, [x, y, w, h]] of SHOTS) {
        await size(1440, 900); await to(code);
        // The screen is painted again at the size of the frame, without the page around it.
        const data = await run(`(async () => { const M = PLUMELINE, i = new Image(); i.src = "../refs/invasion-jasa/${frame}"; await i.decode(); const W = ${w}, H = ${h}, c = PEN.canvas(${name.startsWith("wall") ? "W" : "W * 2 + 12"}, ${name.startsWith("wall") ? "H * 2 + 12" : "H"}), g = c.getContext("2d"); g.fillStyle = "#777"; g.fillRect(0, 0, c.width, c.height);
          if (${JSON.stringify(name)} === "link") { ${WARP} } else g.drawImage(i, 0, 0, ${name.startsWith("wall") ? `W, H, 0, 0, W, H` : `W, H`});
          const s = PEN.canvas(W, H), q = s.getContext("2d"); PEN.forget(); PEN.seen = [${x}, ${y}, W, H]; q.translate(${-x}, ${-y}); (M.S.view === "wall" ? WALL.draw : SCREENS[M.S.view])(q, M.F, M.m, () => {}, 1); g.drawImage(s, ${name.startsWith("wall") ? "0, H + 12" : "W + 12, 0"}); return c.toDataURL("image/webp", .86); })()`);
        fs.writeFileSync(path.join(out, `compare_${name}.webp`), Buffer.from(data.split(",")[1], "base64")); console.log(name, ...problems.splice(0));
      }
      return;
    }
    if (rest.includes("--play")) {
      const VK = { Enter: 13, Tab: 9, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 }, key = async (k) => { const v = { key: k, code: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...v, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...v }); };
      await size(1440, 900); await open("/invasion-jasa/"); await until("PLUMELINE.ready"); const t0 = Date.now(); let worst = 0, n = 0; const press = async (k) => { const b = await run("PLUMELINE.frames"), t = Date.now(); await key(k); await until(`PLUMELINE.frames > ${b}`); const took = Date.now() - t; if (took > 200) console.log("slow answer:", k, await run("PLUMELINE.S.stage"), took, "ms, picture", await run("PLUMELINE.took")); worst = Math.max(worst, took); n++; };
      await press("Enter"); for (const k of "24351") await press(k); await press("Enter"); await until("PLUMELINE.S.clock > 1"); await shot("play_rise"); await until("PLUMELINE.F.mark() > .96"); await press("Enter"); await sleep(700); await shot("play_sep"); await until("PLUMELINE.S.call === 1 && PLUMELINE.F.mark() > .96"); await press("Enter"); await until("PLUMELINE.S.stage === 'up'"); await press("Enter");
      const wait = () => until("!PLUMELINE.F.running()"); await wait(); for (let i = 0; i < 3; i++) await press("ArrowUp"); await press("Enter"); await sleep(200); await wait(); await press("ArrowDown"); await press("ArrowDown"); await press("Enter"); await until("PLUMELINE.S.stage === 'orbit'"); await press("Enter"); await press("3"); for (let i = 0; i < 4; i++) await press("ArrowRight"); await press("Enter"); await sleep(2600); await shot("play_talk"); await press("1"); await press("Enter"); await sleep(1500); await shot("play_film");
      console.log(await run("PLUMELINE.F.now()"), "\nkeys", n, "slowest answer", worst, "ms, seconds", (Date.now() - t0) / 1000, "last picture", await run("PLUMELINE.took"), "heavy", await run("PLUMELINE.heavy"), ...problems); return;
    }
    const narrow = rest.includes("--narrow"), names = rest.filter((r) => !r.startsWith("--")); await size(...(narrow ? [360, 740] : [1440, 900]));
    for (const state of names.length ? names : Object.keys(STATES)) { await to(STATES[state]); await shot(state + (narrow ? "_360" : ""), narrow); console.log(state, (await run("PLUMELINE.took")).toFixed(0), "ms", ...problems.splice(0)); }
  });
})().catch((e) => { console.error(e); process.exit(1); });
