"use strict";
/* Captures with headless Chrome, one browser for everything. The states come from window.RESCLOSA (not game interface).
   Usage: node uac-terminal/capture.js <out-dir> [--narrow] [state ...] */
const fs = require("node:fs"), path = require("node:path");
const args = process.argv.slice(2), narrow = args.includes("--narrow"), [out, ...wanted] = args.filter((a) => a !== "--narrow");
if (!out) { console.error("usage: capture.js <out-dir> [--narrow] [state ...]"); process.exit(2); }
const relay = (t) => `U.t = ${t}; Q.show('relay');`, cut = "B.isolate(B.culprit);", on = cut + "B.reset();", cells = on + "B.take('steady'); B.move('pumps', 4); B.move('heat', 2);";
const STATES = {
  "s1-alert": "", "s1-touch": relay(.2), "s1-scan": relay(1.6), "s1-gaps": relay(3.4), "s1-list": relay(6.7), "s1-silent": relay(9.9), "s1-corner": relay(12.3), "s1-map": relay(14.9), "s1-mark": relay(16.4), "s1-zoom": relay(18.3), "s1-frame": relay(18.7), "s1-camera": relay(21), "s1-pair": relay(25), "s1-comms": relay(29), "s1-call": relay(36), "s1-end": on + "Q.show('end');",
  "s2-ready": "Q.show('terminal');", "s2-play": "U.record = B.records.findIndex((r) => r.leak); U.play = { t: 4.9 }; U.now = 3; Q.show('terminal');", "s2-heard": "B.records.forEach((r) => B.heard.add(r.name)); U.now = 3; Q.show('terminal');",
  "s3-lines": "U.t = 2.6; Q.show('calibrate');", "s3-red": "U.t = 3.3; Q.show('calibrate');", "s3-aim": "U.t = 4.5; Q.show('calibrate');", "s3-found": "U.t = 6; Q.show('calibrate');", "s3-room": "U.notice = { head: 'MAP UPDATED', text: 'Corridor C2', from: 0 }; U.now = .8; Q.show('room');", "s3-cold": "B.warmth = 9; U.now = 20; Q.show('room');", "s3-lit": cells + "U.now = 20; Q.show('room');", "s3-open": cells + "B.water = 0; B.open = true; U.now = 20; Q.show('room'); document.querySelector('.room').classList.add('opening');",
  "s4-cells": cells + "Q.show('menus');", "s4-map": on + "U.tab = 'map'; Q.show('menus');", "s4-kit": cells + "U.tab = 'kit'; Q.show('menus');", "s4-log": "U.tab = 'log'; U.entry = ['STATION', 1]; Q.show('menus');",
  "s6-power": "Q.show('power');", "s6-power-on": on + "Q.show('power');", "s6-lost": "Q.show('feed');", "s6-gallery": on + "Q.show('feed');", "s6-drone": on + "Q.show('drone');",
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    await send("Emulation.setDeviceMetricsOverride", narrow ? { width: 360, height: 740, deviceScaleFactor: 1, mobile: true } : { width: 1600, height: 1040, deviceScaleFactor: 1, mobile: false }); await open("/uac-terminal/"); await run("document.fonts.ready.then(() => 1)");
    if (!narrow) await run("document.querySelector('#stage').style.width = '1600px'");
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      await run(`(() => { const Q = RESCLOSA; Q.freeze(); Q.begin(5); const B = Q.base, U = Q.ui; U.now = 1; ${STATES[name]} document.activeElement?.blur(); })()`); await sleep(350); await run("document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* endless */ } })"); await sleep(150);
      const clip = await run(`(() => { const r = document.querySelector(${narrow ? "'body'" : "'#stage'"}).getBoundingClientRect(); return { x: 0, y: r.y + scrollY, width: r.width, height: r.height, scale: 1 }; })()`);
      const wide = await run("document.documentElement.scrollWidth - innerWidth"); if (wide > 0) console.log(name, "too wide by", wide);
      const s = await send("Page.captureScreenshot", { format: "png", clip, captureBeyondViewport: true }); fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(s.data, "base64"));
    }
    if (problems.length) { console.log(problems); process.exitCode = 1; }
  });
})();
