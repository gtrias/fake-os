"use strict";
/* Captures with one headless Chrome. States come from window.NIGHTJAR, which is not part of the ship.
   node watchmen-owlship/capture.js <out-dir>            every screen alone, in the pixels of its frame and in the state of its frame
   node watchmen-owlship/capture.js <out-dir> --page     whole pages: 1440, 1000 and 360 px wide
   node watchmen-owlship/capture.js <out-dir> --visit [seconds]   a night with real keys and in real time; how long a key waits for its picture */
const fs = require("node:fs"), path = require("node:path"), [, , out, mode] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [--page | --visit]"); process.exit(2); }

/* What the frames of the design show at their first picture, in the tribute's own words. */
const V = `{ nose: -2, bank: 2, turn: 0, range: 125.83, hdg: 58, brg: 25.509, speed: 16.588, alt: 40, wind: 59.83, gust: false, grid: "C-4", over: "S ROOF", call: "S ROOF", trip: "2ND", tripWord: "S.02 B", minutes: "39.309", flood: "30.000", ahead: 46, side: -2.4, off: 3, look: .4, word: "SCANNING", blink: false, since: 0, seats: [], hint: 0, keys: {}, mix: 0, vs: .22, from: 220, fans: [0, 0, 1, 1], breath: 1, rope: 1, width: 1, roofs: ["red", "red", "white", "red", "white", "red"], nums: [226, 189, 151, 890] }`;
const O = "{ spin: 0, zoom: 1, grey: true, scale: 1.3, near: 1.3, age: 9, turn: 20, knob: 0, t: .64, still: true }";
const SHOTS = {
  s1_flight: [1148, 646, `WHEEL.draw(p, { ...v, wind: 1495 / 100 }, false)`], s1_flight_f24: [1148, 646, `WHEEL.draw(p, { ...v, nose: .9, bank: -.6, keys: { hail: false } }, false)`], s1_scan: [1148, 646, `WHEEL.draw(p, { ...v, mix: 1 }, false)`], s1_scan_dim: [1148, 646, `WHEEL.draw(p, { ...v, mix: 1, blink: true, since: .24 }, false)`],
  s2_hud: [1080, 660, `DIALS.hud(p, { ...v, speed: 50, wind: 38.882 }, 9)`], s2_hud_f12: [1080, 660, `DIALS.hud(p, v, .32)`], s2_hud_f16: [1080, 660, `DIALS.hud(p, v, .5)`], s2_hud_f20: [1080, 660, `DIALS.hud(p, v, .66)`],
  s3_loupe: [1271, 882, `MONITORS.loupe(p, null, { ...v, nose: -9.2, ahead: 2.6 }, o)`], s3_chart: [1271, 882, `MONITORS.chart(p, S, v, o)`], s3_dials: [1271, 882, `MONITORS.dials(p, S, { ...v, speed: 50 })`], s3_fans: [1271, 882, `MONITORS.fans(p, null, v, o)`], s3_tools: [1271, 882, `MONITORS.tools(p, null, v, o)`],
};
const near = (id, more = "") => `const g = TOWN.groups.find((q) => q.id === "${id}"); N.go(); N.set({ x: g.x - 24, y: g.y - 20, hdg: 50, mode: "scan", since: 9, v: 0, alt: 25, ax: g.x, ay: g.y, goal: "${id}", wind: 34, t: 20, ${more} }); for (let i = 0; i < 40; i++) N.tick(.034); N.settle();`;
const PAGES = {
  start: "", flight: `N.go(); N.set({ x: 60, y: 60, hdg: 30, v: 15, yaw: 0, bank: 3, wheel: .3, goal: "mill" }); for (let i = 0; i < 30; i++) N.tick(.034);`, scan: near("mill"), found: near("mill") + "N.show('window');", chapel: near("chapel"), market: near("market"), tower: near("tower") , inn: near("inn"), bus: near("bus"),
  lift: near("mill") + `document.getElementById("go").click(); for (let i = 0; i < 300; i++) { N.set({ ax: 118, ay: 152 }); N.tick(.034); if (N.S.job?.t > .9) break; }`, chart: near("mill") + "N.show('chart'); for (let i = 0; i < 60; i++) N.tick(.034);", loupe: near("inn") + "N.show('loupe');", dials: near("mill") + "N.show('dials');", fans: near("mill", "fans: [1, 0, 1, 1]") + "N.show('fans');", tools: near("mill") + "N.show('tools');", hill: `N.go(); N.set({ x: -235, y: 110, hdg: 0, mode: "scan", ax: -240, ay: 150, aboard: ["mill"], goal: "hill" }); N.S.groups[0].state = "aboard"; for (let i = 0; i < 40; i++) N.tick(.034); N.settle();`,
  end: `N.go(); for (const g of N.S.groups) { g.state = "safe"; g.open = true; } N.set({ phase: "done", trips: 3, landings: [["mill", "bus"], ["chapel", "market"], ["inn", "tower"]], x: -205, y: 108, hdg: -40 }); N.dawn(1); for (let i = 0; i < 60; i++) N.tick(.034);`,
};

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height, k = 1) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: k, mobile: width < 600 }), only = process.argv.slice(mode?.startsWith("--") ? 4 : 3); await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    if (mode === "--visit") return visit({ send, run, open, sleep, size });
    if (mode === "--page") for (const [w, h] of [[1440, 900], [1000, 700], [360, 740]]) for (const [name, code] of Object.entries(PAGES)) {
      if (only.length && !only.some((q) => q === name || q === `${name}-${w}`)) continue; if (!only.length && w === 1000 && !["start", "scan"].includes(name)) continue; await size(w, h, w < 600 ? 2 : 1); await open("/watchmen-owlship/"); await run(`(async () => { await document.fonts.ready; const N = NIGHTJAR; N.freeze(); N.sharp(w = ${w < 600 ? 1 : .8}); N.set({ seed: 1 }); ${code} N.settle(); N.paint(); })()`.replace("w = ", "")); await sleep(150); const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(name, w, "sideways", over);
      fs.writeFileSync(path.join(out, `${name}-${w}.jpg`), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 88 })).data, "base64")); console.log(`${name}-${w}`);
    } else {
      await size(1200, 800); await open("/watchmen-owlship/"); await run("(async () => { await document.fonts.ready; NIGHTJAR.freeze(); return 1; })()");
      for (const [name, [w, h, code]] of Object.entries(SHOTS)) { if (only.length && !only.includes(name)) continue; const data = await run(`(() => { const c = document.createElement("canvas"); c.width = ${w}; c.height = ${h}; const p = PEN.make(c), v = ${V}, o = ${O}, S = FLIGHT.fresh(1); S.x = 5; S.y = 40; S.goal = "bus"; ${code}; const b = document.createElement("canvas"); b.width = ${w}; b.height = ${h}; const g = b.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, ${w}, ${h}); g.drawImage(c, 0, 0); return b.toDataURL("image/png"); })()`); fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(data.split(",")[1], "base64")); console.log(name); }
    }
    if (problems.length) { console.log(problems); process.exitCode = 1; }
  });
})().catch((e) => { console.error(e); process.exit(1); });

/* A night with real keys in real time; the pilot reads what the screens say. Prints how long a key waited for its picture. */
async function visit({ send, run, open, sleep, size }) {
  const VK = { Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }, key = (type, k) => send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0), ...(type === "keyDown" && k === "Enter" && { text: "\r" }) }), tap = async (k) => { await key("keyDown", k); await key("keyUp", k); }, down = {}, put = async (k, on) => { if (Boolean(down[k]) !== on) { down[k] = on; await key(on ? "keyDown" : "keyUp", k); } };
  await size(1280, 800); await open("/watchmen-owlship/"); await run(`window.pilot = ${require("./pilot.js")}; window.waits = []; window.pictures = 0; addEventListener("keydown", (e) => { const t = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => waits.push(Math.round(performance.now() - t)))); }, true); (function count() { pictures++; requestAnimationFrame(count); })(); 1`);
  const t0 = Date.now(), told = async (what) => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s  ${what}`); let said = ""; await sleep(1500); await tap("Enter"); await tap("c"); await tap("c");
  for (const most = Number(process.argv[4] || 540) * 1e3; Date.now() - t0 < most;) {
    const q = await run(`(() => { const S = NIGHTJAR.S; return { h: pilot(FLIGHT, S), news: document.getElementById("news").textContent, phase: S.phase, trips: S.trips, focus: document.activeElement.id }; })()`); if (q.focus !== "go") throw new Error(`focus on ${q.focus}`); if (q.news !== said) { said = q.news; await told(said); } if (q.phase === "done") break;
    await put("ArrowLeft", q.h.turn < -.3); await put("ArrowRight", q.h.turn > .3); await put("ArrowUp", q.h.push > 0); await put("ArrowDown", q.h.push < 0); if (q.h.act === "go") { await tap("Enter"); await sleep(120); } if (q.h.act === "horn") await tap("h"); if (q.h.act === "fan") for (const k of ["6", "x", "1"]) await tap(k); await sleep(60);
  }
  await sleep(1000); const r = await run(`({ waits: waits.sort((a, b) => a - b), k: NIGHTJAR.size.k, soft: Boolean(NIGHTJAR.soft), goal: document.getElementById("goal").textContent, pictures })`); await told(r.goal); console.log(`${r.waits.length} keys; the middle one waited ${r.waits[r.waits.length >> 1]} ms, the longest ${r.waits.at(-1)} ms; ${(r.pictures / (Date.now() - t0) * 1000).toFixed(1)} pictures a second; window at ${r.k.toFixed(2)} of its size${r.soft ? ", drawn with lines" : ""}`);
}
