"use strict";
/* node 2036-origin-unknown-arti/capture.js <out-dir>            the head in the poses of the frames, and the pages
   node 2036-origin-unknown-arti/capture.js --visit <out-dir>    a real visit in real time, with real keys: how long a key waits until the page has changed
   Needs Chrome. compare/compare.py puts the poses next to the frames. */
const fs = require("node:fs"), path = require("node:path");
const visit = process.argv[2] === "--visit", out = path.resolve(process.argv[visit ? 3 : 2] ?? "captures");
/* Camera of each frame, fitted to the edge of the head, the ring, the glass and the triangle: compare/README.md. */
const pose = (w, h, x, y, z, yaw, pitch, roll, f) => ({ px: w / 2, py: h / 2, f, x, y, z, yaw, pitch, roll });
const base = { sides: [0, 0, 0], fly: 0, dawn: 0, lamps: null };
const STATES = {
  wrong: [1600, 900, { ...base, pose: pose(1600, 900, -.122, .266, 4.285, -.032, .061, .033, 1791.5), look: { wrong: 1 }, arm: [792, -300] }],
  open: [1600, 900, { ...base, pose: pose(1600, 900, .015, .215, 2.549, .097, .162, .042, 1641.8), look: { open: 1 }, arm: [830, -900] }],
  weigh: [1600, 900, { ...base, pose: pose(1600, 900, -2.354, .216, 8.646, .261, .044, .027, 1743.5), look: { weigh: 1 }, arm: [345, -300], plain: ["#1e1f29", "#17171d"] }],
  weigh_side: [1600, 900, { ...base, pose: pose(1600, 900, 2.821, .328, 9.556, .291, .071, .033, 1617.1), look: { weigh: 1 }, arm: [1130, -300], plain: ["#1e1f29", "#17171d"] }],
  asks: [1600, 900, { ...base, pose: pose(1600, 900, -.321, .215, 6.762, -.326, -.067, -.049, 2263.7), look: { asks: 1 }, arm: [960, -160] }],
  rest: [1600, 680, { ...base, pose: pose(1600, 680, -1.226, -.446, 19.014, .273, -.081, .155, 4518.7), look: { rest: 1 }, arm: [440, -400], shade: .55, plain: ["#1c2628", "#12181a"], lamps: [268, 390, 40, 20] }],
  rest_space: [1600, 680, { ...base, pose: pose(1600, 680, 1.904, -.482, 5.025, -.741, .018, .145, 1209.3), look: { rest: 1 }, arm: [1660, -60], shade: .2, plain: ["#0f2a44", "#081423"] }],
  rest_side: [1600, 680, { ...base, pose: pose(1600, 680, 1.124, -.172, 43.651, -.685, -.06, .095, 20000), look: { rest: 1 }, arm: [1500, -900], shade: .62, plain: ["#26262c", "#17171b"] }],
};
const HOLD = "const T = TRIVET; T.hold(); T.advance(1);", GO = (a, b, d) => `T.pick('${a}', '${b}', '${d}'); T.ask(); T.advance(4);`;
const TO = { start: HOLD, half: `${HOLD} T.pick('gate', 'one', 'farm'); T.ask(); T.advance(3); T.pick('gate', 'half'); T.advance(2);`, weigh: `${HOLD} T.pick('gate', 'half', 'farm'); T.ask(); T.advance(.9);`, open: `${HOLD} ${GO("turbine", "half", "eels")} T.deeper(); T.advance(3);`, wrong: `${HOLD} ${GO("gate", "half", "farm")} T.deeper(); T.deeper(); T.advance(3);` };
TO.asks = `${HOLD} for (const [a, b, d, v] of [['turbine', 'half', 'eels', 0], ['crew', 'rain', 'crew', 1], ['gate', 'half', 'farm', 1], ['sleep', 'wake', 'self', 1], ['boat', 'down', 'boat', 1]]) { T.pick(a, b, d); T.ask(); T.advance(2); T.deeper(); T.deeper(); T.sign(v); } T.advance(3);`;
TO.report = `${TO.asks} T.pick(null, null, 'mill'); T.ask(); T.advance(4);`;
const PAGES = Object.fromEntries([...Object.keys(TO).map((k) => [k, [1440, 900, TO[k]]]), ...["start", "half", "wrong", "report"].map((k) => ["phone_" + k, [360, 740, TO[k]]]), ["small", [1280, 720, TO.half]], ["tablet", [820, 1180, TO.half]], ["edge", [1200, 660, TO.half]], ["desk", [1024, 768, TO.half]], ["side", [800, 360, TO.half]], ["wide", [1920, 1080, TO.open]]]);
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"), only = process.argv.slice(visit ? 4 : 3); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 900 });
    const save = async (name, full) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full })).data, "base64"));
    if (visit) return play({ send, run, open, size, save, problems });
    for (const [name, [w, h, s]] of Object.entries(STATES)) { if (only.length && !only.includes(name)) continue; await size(w, h); await open("/2036-origin-unknown-arti/"); await run(`(() => { const s = document.createElement("style"); s.textContent = ".site-bar, form, #say { display: none !important } main { padding: 0 !important; display: block !important; height: 100vh } #front { position: static !important }"; document.head.append(s); TRIVET.hold(); TRIVET.pose(${JSON.stringify(s)}); })()`); await save("state_" + name); }
    for (const [name, [w, h, code]] of Object.entries(PAGES)) {
      if (only.length && !only.includes("page_" + name)) continue; await size(w, h); await open("/2036-origin-unknown-arti/"); await run(`(() => { ${code} })()`); await run("new Promise((r) => setTimeout(r, 2600))"); await run("TRIVET.draw()"); await save("page_" + name);
      console.log(name, "sideways", await run("document.documentElement.scrollWidth - innerWidth"), "height", await run("document.documentElement.scrollHeight"), "focus", await run("document.activeElement.id || document.activeElement.value"));
    }
    console.log("problems", problems);
  });
})();

/* A whole night with the keys alone: Tab, arrows and Enter. */
async function play({ send, run, open, size, save, problems }) {
  await size(1440, 900); await open("/2036-origin-unknown-arti/"); const waits = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms)), CODE = { Enter: 13, Tab: 9, ArrowDown: 40 };
  const key = async (k) => { const t = performance.now(); for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: CODE[k], text: k === "Enter" && type === "keyDown" ? "\r" : undefined }); await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))"); waits.push(performance.now() - t); };
  const until = async (e) => { for (let i = 0; i < 600; i++) { if (await run(e)) return; await sleep(20); } throw new Error("never: " + e); };
  const began = Date.now(); await key("Enter"); await sleep(2500); await save("visit_why");
  for (const [n, a] of Object.entries({ turbine: ["half", "eels"], crew: ["rain", "crew"], gate: ["half", "farm"], sleep: ["wake", "self"], boat: ["down", "boat"] })) {
    for (const [side, v] of [["what", n], ["alt", a[0]], ["who", a[1]]]) { for (let i = 0; i < 20 && await run("document.activeElement.name") !== side; i++) await key("Tab"); for (let i = 0; i < 9 && await run(`document.querySelector("[name=${side}]:checked")?.value`) !== v; i++) await key("ArrowDown"); }
    await key("Enter"); await until("TRIVET.night.phase === 'deep' && !TRIVET.busy"); await sleep(1500); await key("Enter"); await sleep(1500); await key("Enter"); await sleep(1500); await save("visit_" + n); await key("Enter"); await sleep(600);
  }
  await key("ArrowDown"); await key("Enter"); await until("TRIVET.night.phase === 'report'"); await sleep(3000); await save("visit_end"); waits.sort((a, b) => a - b);
  console.log("seconds", (Date.now() - began) / 1000, "| keys", waits.length, "| wait for the page, ms: middle", Math.round(waits[waits.length >> 1]), "longest", Math.round(waits.at(-1)), "| quality", await run("TRIVET.quality"), "| pictures", await run("TRIVET.pictures"));
  await sleep(33000); const n = await run("TRIVET.pictures"); await sleep(2000); console.log("half a minute later, pictures drawn in 2 s:", await run("TRIVET.pictures") - n, "| problems", problems);
}
