"use strict";
/* node descent-pyrogx/capture.js <out-dir>           the states of the comparisons, and the page at five sizes
   node descent-pyrogx/capture.js --visit <out-dir>   a real visit in real time, with real keys: how long a key waits for its picture
   Needs Chrome. compare/compare.py puts the states next to the frames. */
const fs = require("node:fs"), path = require("node:path");
const visit = process.argv[2] === "--visit", out = path.resolve(process.argv[visit ? 3 : 2] ?? "captures");
/* Each state brings the instruments to the values that the frame shows. */
const FLY = "const S = SHAFTLINE, F = S.F, P = F.m.at, m = F.m, V = MINE.V; S.hold(); F.act(); F.act(); F.lines = []; F.sounds = []; const put = (p, id, to, roll = 0) => { F.p = p; F.at = m.locate(p, id); const f = V.unit(V.sub(to, p)); let r = V.unit(V.cross([0, 1, 0], f)), u = V.cross(f, r); [r, u] = [V.add(V.mul(r, Math.cos(roll)), u, Math.sin(roll)), V.add(V.mul(u, Math.cos(roll)), r, -Math.sin(roll))]; Object.assign(F, { f, r, u, v: [0, 0, 0], spin: [0, 0, 0] }); F.goalAt = -1; }, mid = (id) => m.rooms[id].mid, bay = (id, s) => m.gate(id, s); const set = (o) => Object.assign(F, o);";
const STATES = {
  slate: `${FLY} put(V.lerp(mid(P.g1[1]), bay(P.g1[1], 0), .5), P.g1[1], V.add(mid(P.g1[3]), [0, 3, 0]), .12); set({ cells: 150, field: 143, tool: "HUSH" }); S.draw();`,
  ember: `${FLY} F.t = 1.2; put(V.lerp(mid(P.steam[1]), bay(P.steam[1], 0), .8), P.steam[1], V.add(mid(P.steam[2]), [4, 1, 0]), -.2); set({ cells: 142, field: 141 }); S.draw();`,
  low_energy: `${FLY} const g = bay(P.d2, 1), n = V.mul(m.out(P.d2, 1), -1); put(V.add(V.add(g, n, 17), [0, 0, 3]), P.hot, V.add(g, [0, -1, -3]), .15); const h = F.haulers[0]; h.p = V.add(V.add(g, n, 5), [0, -2.5, 0]); h.room = F.at; h.f = V.unit(V.add(n, [0, 0, .3])); set({ cells: 72, field: 153, store: "FOAM", counts: { FLARE: 20, FOAM: 3 } }); S.draw();`,
  low_field: `${FLY} const g = bay(P.d2, 1), n = V.mul(m.out(P.d2, 1), -1); put(V.add(V.add(g, n, 24), [0, 2, 10]), P.hot, V.add(g, [0, -12, 12]), .1); set({ cells: 113, field: 38, store: "FOAM", counts: { FLARE: 20, FOAM: 3 } }); F.say("THIS DOOR WANTS THE YELLOW PASS."); S.draw();`,
  passes: `${FLY} put(V.lerp(mid(P.road[0]), bay(P.road[0], 0), .6), P.road[0], mid(P.road[2])); set({ cells: 132, field: 121, tool: "HUSH", passes: ["blue", "yellow", "red"] }); S.draw();`,
  hit: `${FLY} put(V.lerp(mid(P.road[0]), bay(P.road[0], 0), .6), P.road[0], mid(P.road[2])); set({ cells: 136, field: 122, tool: "HUSH", passes: ["blue", "yellow", "red"] }); F.colour("red"); S.draw();`,
  field: `${FLY} put(V.lerp(mid(P.chimney[3]), bay(P.chimney[3], 0), .6), P.chimney[3], mid(P.chimney[5])); set({ cells: 138, field: 94, store: "FOAM" }); F.colour("violet"); F.say("HULL FIELD UP TO 94."); S.draw();`,
  cells: `${FLY} put(V.lerp(mid(P.bay), bay(P.bay, 0), .7), P.bay, mid(P.works)); set({ cells: 114, field: 115, store: "FOAM" }); F.colour("yellow"); F.say("CELLS UP TO 150."); S.draw();`,
  call: "SHAFTLINE.hold(); SHAFTLINE.draw();",
  report: "const S = SHAFTLINE, F = S.F; S.hold(); F.state = 'home'; F.took = 312; S.draw();",
  sheet: "const S = SHAFTLINE, F = S.F; S.hold(); F.act(); F.t = 14.2; S.draw();",
};
const PAGES = { start: [1280, 813, ""], flight: [1280, 813, `${FLY} F.act(); S.advance(4.2);`], phone: [360, 740, ""], phone_flight: [360, 740, `${FLY} F.act(); S.advance(4.2);`], short: [900, 420, `${FLY} S.advance(.1);`], tablet: [768, 1024, `${FLY} S.advance(.1);`] };
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: width < 500 ? 2 : 1, mobile: width < 500 });
    const save = async (name, clip) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", clip })).data, "base64"));
    if (visit) return play({ send, run, open, size, save, problems });
    await size(1312, 661);
    for (const [name, code] of Object.entries(STATES)) { await open("/descent-pyrogx/"); await run(`(() => { ${code} document.activeElement.blur(); })()`); const [x, y, width, height] = await run("(() => { const r = document.getElementById('screen').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()"); await save("state_" + name, { x, y, width, height, scale: 1 }); console.log(name, width, height); }
    for (const [name, [w, h, code]] of Object.entries(PAGES)) { await size(w, h); await open("/descent-pyrogx/"); if (code) await run(`(() => { ${code} })()`); await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))"); await save("page_" + name); console.log(name, "sideways", await run("document.documentElement.scrollWidth - innerWidth"), "height", await run("document.documentElement.scrollHeight")); }
    console.log("problems", problems);
  });
})();

/* The keys a visitor would press: Enter for the next thing, and the stick now and then. */
async function play({ send, run, open, size, save, problems }) {
  await size(1280, 813); await open("/descent-pyrogx/"); const waits = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const key = async (k, long = 0) => { const from = await run("SHAFTLINE.pictures"), t = performance.now(), code = k === "Enter" ? 13 : k.toUpperCase().charCodeAt(0); await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, windowsVirtualKeyCode: code, text: k === "Enter" ? "\r" : k }); while (await run("SHAFTLINE.pictures") === from) await sleep(4); waits.push(performance.now() - t); await sleep(long); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, windowsVirtualKeyCode: code }); };
  await key("Enter"); await sleep(1500); await key("Enter"); const began = Date.now(); let shot = 0, turns = 0, at = -1, since = Date.now();
  for (;;) {
    const s = await run("(() => { const F = SHAFTLINE.F; return { state: F.state, d: F.next.do, on: F.aboard.length, at: F.at, p: F.p }; })()"); if (s.state === "home" || Date.now() - began > 6e5) break;
    if (s.at !== at) { at = s.at; since = Date.now(); } if (Date.now() - since > 60000) { console.log("no way on from room", at, s); break; }
    if (s.d !== "stop") await key("Enter"); else if (++turns % 23 === 0) { await key("e", 200); await key("w", 300); } if (s.on > shot) { shot = s.on; await save("visit_" + shot); } await sleep(350);
  }
  await sleep(600); await save("visit_end"); waits.sort((a, b) => a - b); console.log(await run("SHAFTLINE.F.state"), "| real seconds", (Date.now() - began) / 1000, "| flight", await run("SHAFTLINE.F.took"), "| keys", waits.length, "| wait for the picture, ms: middle", Math.round(waits[waits.length >> 1]), "longest", Math.round(waits.at(-1)), "| pictures", await run("SHAFTLINE.pictures"), "| cost of one, ms", await run("SHAFTLINE.cost"));
  const n = await run("SHAFTLINE.pictures"); await sleep(1500); console.log("at rest, pictures drawn in 1.5 s:", await run("SHAFTLINE.pictures") - n, "| problems", problems);
}
