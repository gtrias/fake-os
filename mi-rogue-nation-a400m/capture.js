// Captures of LONGHAND in headless Chrome:
//   node mi-rogue-nation-a400m/capture.js <out-dir> [state …] [--narrow]   the page in each state, 1440 x 900 or 360 x 740
//   node mi-rogue-nation-a400m/capture.js <out-dir> --compare              each frame beside the tablet, 1200 x 675 each
//   node mi-rogue-nation-a400m/capture.js <out-dir> --play                 a whole first visit with real keys and real time
"use strict";
const fs = require("node:fs"), path = require("node:path");
const [out, ...rest] = process.argv.slice(2); if (!out) { console.error("usage: node mi-rogue-nation-a400m/capture.js <out-dir> [state …] [--narrow] [--compare] [--play]"); process.exit(2); }
const fuel = `A("answer");`, hyd = `${fuel} A("pump:2"); A("bypass"); A("flow:2", 15); A("tab:hyd");`, power = `${hyd} for (const i of [0, 1, 2]) A("valve:" + i); A("line:1:0", 3); A("tab:power");`, ramp = `${power} A("ask"); for (const i of [1, 6, 10]) A("bus:" + i); A("tab:hatch");`, latch = `${ramp} for (const i of [0, 0, 1, 1, 1, 1, 0, 0]) A("jack:" + i);`, ring = `${latch} for (const i of [1, 6, 7, 2, 4, 5]) A("pin:" + i); A("tab:cargo");`, full = `${ring} for (const i of [0, 3, 1, 4, 2, 5]) A("gate:" + i);`;
const STATES = { call: "", fuel, "fuel-no": `${fuel} A("bypass");`, hyd, power, "power-asked": `${power} A("ask"); A("bus:1"); A("bus:5");`, ramp, "ramp-half": `${ramp} A("jack:0"); A("jack:1"); A("jack:1");`, latch, "latch-mid": `${latch} A("pin:1"); A("pin:6");`, ring, "ring-two": `${ring} A("gate:0"); A("gate:3");`, "ring-top": `${ring} A("gate:0"); A("gate:3"); M.above(true);`, "ring-full": full, down: `${full} A("clear");` };
const SHOTS = [["fuel", "M_003", fuel], ["hydraulics", "M_004", hyd], ["power", "M_016", power], ["ramp", "M_017", `${ramp} A("jack:0"); A("jack:1"); A("jack:0"); A("jack:1");`], ["latch", "M_018", latch], ["ring-side", "M_014", ring], ["ring-above", "M_013", `${ring} M.above(true);`]];
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    const until = async (e, ms = 40000) => { const t = Date.now(); while (!await run(e).catch(() => false)) { if (Date.now() - t > ms) throw new Error("never came: " + e); await sleep(40); } };
    const to = async (code) => { await open("/mi-rogue-nation-a400m/"); await until("globalThis.LONGHAND?.ready"); await run(`(() => { const M = LONGHAND, A = M.act; M.freeze(); ${code} M.settle(); return 1; })()`); await sleep(60); };
    const shot = async (name, clip, all) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!all, ...(clip && { clip }) })).data, "base64"));
    if (rest.includes("--compare")) {
      await size(1200, 900);
      for (const [name, frame, code] of SHOTS) {
        await to(code); const box = await run(`(() => { const r = document.querySelector(".tablet:not([hidden])").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1200 / r.width }; })()`), mine = (await send("Page.captureScreenshot", { format: "png", clip: box })).data;
        const data = await run(`(async () => { const l = async (s) => { const i = new Image(); i.src = s; await i.decode(); return i; }, a = await l("../refs/mi-rogue-nation-a400m/${frame}.jpg"), b = await l("data:image/png;base64,${mine}"), c = document.createElement("canvas"); c.width = 2412; c.height = 675; const g = c.getContext("2d"); g.fillStyle = "#777"; g.fillRect(0, 0, 2412, 675); g.drawImage(a, 0, 0, 1200, 675); g.drawImage(b, 1212, 0, 1200, 675); return c.toDataURL("image/webp", .84); })()`);
        fs.writeFileSync(path.join(out, `compare_${name}.webp`), Buffer.from(data.split(",")[1], "base64")); console.log(name, ...problems.splice(0));
      }
      return;
    }
    if (rest.includes("--play")) {
      const VK = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowRight: 39 }; let worst = 0, n = 0;
      const press = async (k, mod = 0) => { const v = { key: k, code: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0), modifiers: mod }, b = await run("LONGHAND.m.frames"), t = Date.now(); await send("Input.dispatchKeyEvent", { type: "keyDown", ...v, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...v }); if (k !== "Tab") await until(`LONGHAND.m.frames > ${b}`); const took = Date.now() - t; if (took > 300) console.log("slow:", k, await run("LONGHAND.look() + ' ' + LONGHAND.S.tab + ' ' + LONGHAND.S.stage"), took, "ms"); worst = Math.max(worst, took); n++; };
      const on = async (id) => { for (let i = 0; i < 30 && await run("document.activeElement.dataset.act") !== id; i++) await press("Tab"); if (await run("document.activeElement.dataset.act") !== id) throw new Error("Tab never reached " + id); }, rests = () => until("!LONGHAND.moving() && LONGHAND.m.full");
      await size(1440, 900); await open("/mi-rogue-nation-a400m/"); await until("globalThis.LONGHAND?.ready"); const t0 = Date.now(); await press("Tab"); await press("Enter"); await rests(); await press("Enter"); await on("bypass"); await press("Enter"); await on("flow:2"); for (let i = 0; i < 12; i++) await press("ArrowRight"); await rests(); await shot("play_fuel");
      await press("Enter"); for (const i of [0, 1, 2]) { await on("valve:" + i); await press("Enter"); } await on("line:1:0"); for (let i = 0; i < 3; i++) await press("ArrowLeft"); await press("Enter"); await rests(); await shot("play_power"); await on("ask"); await press("Enter"); for (const i of [1, 6, 10]) { await on("bus:" + i); await press("Enter"); } await press("Enter"); await on("jack:0"); await press("Enter"); await press("Enter"); await on("jack:1"); for (let i = 0; i < 4; i++) await press("Enter"); await press("Tab", 8); await press("Enter"); await press("Enter"); await rests(); await shot("play_latch");
      for (const i of [1, 6, 7, 2, 4, 5]) { await on("pin:" + i); await press("Enter"); } await press("Enter"); await until("LONGHAND.S.tab === 'cargo'"); for (const i of [0, 3, 1, 4, 2, 5]) { await on("gate:" + i); await press("Enter"); } await press("Enter"); await rests(); await shot("play_down");
      console.log(await run("LONGHAND.S.stage"), "keys", n, "slowest", worst, "ms, seconds", (Date.now() - t0) / 1000, "last picture", await run("LONGHAND.m.took"), "scale", await run("LONGHAND.m.scale"), ...problems); return;
    }
    const small = rest.includes("--narrow"), names = rest.filter((r) => !r.startsWith("--")); await size(...(small ? [360, 740] : [1440, 900]));
    for (const state of names.length ? names : Object.keys(STATES)) { await to(STATES[state]); await shot(state + (small ? "_360" : ""), null, small); console.log(state, (await run("LONGHAND.m.took")).toFixed(0), "ms", ...problems.splice(0)); }
  });
})().catch((e) => { console.error(e); process.exit(1); });
