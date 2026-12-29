"use strict";
/* node xwing-cockpit/capture.js <out-dir>            the states of the comparisons, and the page at three sizes
   node xwing-cockpit/capture.js --visit <out-dir>    a real visit in real time, with real keys: how long a key waits for its picture
   Needs Chrome. compare/compare.py puts the states next to the frames. */
const fs = require("node:fs"), path = require("node:path");
const visit = process.argv[2] === "--visit", out = path.resolve(process.argv[visit ? 3 : 2] ?? "captures");
/* Each state brings the instruments to the values that the frame shows. */
const STILL = "const L = LONGSPUR; L.hold(); const F = L.F; F.start(); L.advance(2); F.message = null; F.queue = []; F.sounds = []; F.spin = [0, 0]; F.roll = 0;";
const AHEAD = (x, y, z) => `F.p[0] + ${x}, F.p[1] + ${y}, F.p[2] + ${z}`;
const STATES = {
  card: `${STILL} F.p = [-900, 900, -900]; F.stray = { id: "stray1", name: "TEASEL 4", p: [${AHEAD(94, 1, 470)}], yaw: .5, lit: true, mode: "lead", t: 0 }; F.chosen = "stray1"; F.known.stray1 = F.t; F.tug.p = [${AHEAD(-130, -60, 420)}]; F.throttle = 3; F.speed = 100; F.arc = [30, 62]; F.cells = 4; F.flares = 6; F.clock = 1339; L.draw();`,
  tally: `${STILL} F.p = [-390, 40, 330]; F.yaw = .12; F.pitch = .02; F.passed = 4; F.throttle = 2; F.speed = 94; F.flares = 6; F.clock = 494; F.chosen = null; L.page = "score"; F.say("g:Engine throttle set to|y: 2/3 power.", true); L.draw();`,
  green: `${STILL} F.p = [-300, 40, 640]; F.yaw = .33; F.throttle = 2; F.speed = 67; F.cells = 0; F.flares = 4; F.clock = 699; F.sight = { id: "candle", phase: "green", t: .6 }; L.draw();`,
  yellow: `${STILL} F.p = [-60, 16, 1090]; F.yaw = .21; F.pitch = .06; F.throttle = 2; F.speed = 67; F.cells = 0; F.flares = 4; F.clock = 697; F.sight = { id: "candle", phase: "yellow", t: .6 }; L.draw();`,
  jump: "const L = LONGSPUR; L.hold(); L.F.start(); L.F.flares = 6; L.advance(.8); L.F.message = null; L.draw();",
};
const PAGES = {
  start: [1280, 813, ""], flight: [1280, 813, `${STILL} F.setThrottle(2); L.advance(6.5); L.draw();`], astray: [1280, 813, "const L = LONGSPUR; L.hold(); const F = L.F; F.start(); for (let i = 0; i < 9000 && !(F.stray?.mode === 'lead' && F.stray.t > 9); i++) { const d = F.step_.do; if (i % 15 === 0 && d && d !== 'behind') F.act(); F.step(1 / 30); } L.draw();"],
  hail: [1280, 813, "const L = LONGSPUR; L.hold(); const F = L.F; F.start(); for (let i = 0; i < 9000 && !(F.hail && F.hail.grains[0].s < 250); i++) { const d = F.step_.do; if (i % 15 === 0 && d && d !== 'behind') F.act(); F.step(1 / 30); } L.draw();"],
  end: [1280, 813, "const L = LONGSPUR; L.hold(); const F = L.F; F.start(); for (let i = 0; i < 20000 && F.state !== 'end'; i++) { const d = F.step_.do; if (i % 15 === 0 && d && d !== 'behind') F.act(); F.step(1 / 30); } L.advance(30);"],
  phone: [360, 740, ""], phone_flight: [360, 740, `${STILL} F.setThrottle(2); L.advance(6.5); L.draw();`], short: [900, 420, ""], tablet: [768, 1024, ""],
};
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: width < 500 ? 2 : 1, mobile: width < 500 });
    const save = async (name, clip) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", clip })).data, "base64"));
    if (visit) return play({ send, run, open, size, save, problems });
    await size(1300, 781);
    for (const [name, code] of Object.entries(STATES)) { await open("/xwing-cockpit/"); await run(`(() => { ${code} document.activeElement.blur(); })()`); const [x, y, width, height] = await run("(() => { const r = document.getElementById('screen').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()"); await save("state_" + name, { x, y, width, height, scale: 1 }); console.log(name, width, height); }
    for (const [name, [w, h, code]] of Object.entries(PAGES)) { await size(w, h); await open("/xwing-cockpit/"); if (code) await run(`(() => { ${code} })()`); await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))"); await save("page_" + name); console.log(name, "sideways", await run("document.documentElement.scrollWidth - innerWidth"), "height", await run("document.documentElement.scrollHeight")); }
    console.log("problems", problems);
  });
})();

/* The keys a visitor would press: Enter for the next thing, and Q, R, F, L when the message line says so. */
async function play({ send, run, open, size, save, problems }) {
  await size(1280, 813); await open("/xwing-cockpit/");
  const waits = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const key = async (k) => {
    const from = await run("LONGSPUR.pictures"), t = performance.now(), code = k === "Enter" ? 13 : k.toUpperCase().charCodeAt(0);
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, windowsVirtualKeyCode: code, text: k === "Enter" ? "\r" : k }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, windowsVirtualKeyCode: code });
    while (await run("LONGSPUR.pictures") === from) await sleep(4); waits.push(performance.now() - t);
  };
  await key("Enter"); const began = Date.now(); let shot = 0;
  for (;;) {
    const s = await run("(() => { const F = LONGSPUR.F; return { state: F.state, d: F.step_.do, throttle: F.throttle, hail: F.hail && F.hail.grains.some((g) => g.s > 0) ? 'FR'[F.hail.from] : '', guard: F.guard, stray: F.stray?.mode, L: F.e.L, clock: F.clock, passed: F.passed }; })()");
    if (s.state === "end" || Date.now() - began > 6e5) break;
    if (s.state === "fly") {
      if (s.hail && s.guard !== s.hail) await key(s.hail.toLowerCase()); else if (s.stray === "tempt" && s.L < 4) await key("l"); else if (s.stray === "tempt" && s.throttle > 1) await key("s");
      else if (!s.stray && s.throttle < 2) await key("w"); else if (s.d && s.d !== "behind") await key("Enter");
      if (s.passed > shot) { shot = s.passed; await save("visit_" + shot); }
    }
    await sleep(400);
  }
  await sleep(6000); await save("visit_end"); waits.sort((a, b) => a - b);
  console.log(await run("LONGSPUR.F.log.at(-1)"), "| real seconds", (Date.now() - began) / 1000 - 6, "| clock left", await run("LONGSPUR.F.clock"), "| keys", waits.length, "| wait for the picture, ms: middle", Math.round(waits[waits.length >> 1]), "longest", Math.round(waits.at(-1)), "| pictures", await run("LONGSPUR.pictures"));
  await sleep(11000); const n = await run("LONGSPUR.pictures"); await sleep(1500); console.log("at rest, pictures drawn in 1.5 s:", await run("LONGSPUR.pictures") - n, "| problems", problems);
}
