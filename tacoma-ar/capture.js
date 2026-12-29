"use strict";
/* Captures with the headless Chrome of tools/chrome.mjs, one browser for all states.
   Usage: node tacoma-ar/capture.js <out-dir> [state ...]     (default: every state)
   "visit" is a real visit in real time, with the loop on: about 45 s. */
const fs = require("node:fs"), path = require("node:path");
const [, , outDir, ...wanted] = process.argv; if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
/* the frames are 16:9, so only the stage is taken, 1568 x 882 */
const calm = "document.head.append(Object.assign(document.createElement('style'), { textContent: '* { transition: none !important }' }));", bare = calm + "document.head.append(Object.assign(document.createElement('style'), { textContent: '.site-bar, .deck, details { display: none !important } .stage { height: 100vh !important }' })); dispatchEvent(new Event('resize'));";
const play = (t, me, more = "") => `G.sign('Mara Sol'); G.stage = 'play'; G.mode = 'play'; G.since = 9; G.t = ${t}; G.events.push({ kind: 'play' }); Object.assign(G.me, ${JSON.stringify(me)}); G.open = ${t > 40}; ${more} P.changed();`;
const rad = (d) => d * Math.PI / 180;
const STORY = require("./story.js"), front = (k, d) => { const { x, y, a } = STORY[k]; return { x: x + Math.sin(rad(a)) * d, y: y + Math.cos(rad(a)) * d, a: rad(a + 180), p: 0 }; };
/* where a flat panel is in its picture: left, top, right, bottom. compare.py reads them */
const flatAt = (k, d, w, h, eye) => { const f = 441 / Math.tan(rad(30)) / d, dy = (eye - STORY[k].h) * f; return [784 - w / 2 * f, 441 + dy - h / 2 * f, 784 + w / 2 * f, 441 + dy + h / 2 * f]; };
const PLACES = { alertflat: () => { const [a, b, c, d] = flatAt("ALERT", 1.45, .96, 1.35, 1.52); return [a + (c - a) * .012, b + (d - b) * .008, c - (c - a) * .012, b + (d - b) * .8]; }, chartflat: () => { const [a, b, c, d] = flatAt("CHART", 1.05, 1.05, 1.05 * 740 / 760, 1.5); return [a + (c - a) * .02, b + (d - b) * .02, c - (c - a) * .02, d - (d - b) * .02]; }, sign: ".sign > svg path", pass: ".pass" };
const DOOR = { x: -.36, y: 3.5, a: 0, p: rad(-1.1) }, COUNTER = { x: -5.2, y: 2.72, a: rad(-90), p: rad(-1.1) };
const STATES = {   /* [width, height, script, whole page] */
  door: [1568, 882, play(111.55, DOOR, "P.eye = 1.26;")], counter: [1568, 882, play(12.8, COUNTER)], held: [1568, 882, play(12.8, { ...COUNTER, y: 2.5 }, "G.mode = 'pause';")], back: [1568, 882, play(20, { x: -4.6, y: 1.5, a: rad(-70), p: 0 }, "G.mode = 'back';")], end: [1568, 882, play(120, { x: -.6, y: 2.4, a: rad(4), p: 0 }, "G.mode = 'end';")],
  helper: [1568, 882, play(40, { x: -5.3, y: 2.7, a: rad(-98), p: rad(4) })], found: [1568, 882, "G.sign('x'); G.since = 5; P.changed();"], noise: [1568, 882, "G.sign('x'); P.noise(5.9); P.changed();"],
  frame: [1568, 882, play(37, { x: -1.0, y: 2.6, a: rad(-14), p: 0 })], desk: [1568, 882, play(37, { x: -1.35, y: 2.7, a: rad(-9), p: 0 }, "G.do(G.act);")], file: [1568, 882, play(37, { x: -1.35, y: 2.7, a: rad(-9), p: 0 }, "G.do(G.act); P.changed(); document.getElementById('icon-0').click();")], chat: [1568, 882, play(80, { x: 1.2, y: 8.2, a: rad(80), p: 0 }, "G.do(G.act); P.changed(); document.getElementById('icon-2').click();")],
  map: [1568, 882, play(70, { x: 0, y: 2, a: 0, p: 0 }, "for (const l of window.STORY.LINES) if (l.from < 52) G.heard[l.id] = 1; P.mine('map');")], pass: [1568, 882, play(70, { x: 0, y: 2, a: 0, p: 0 }, "P.mine('pass');")], report: [1568, 882, play(70, { x: 0, y: 2, a: 0, p: 0 }, "for (const f of ['birds', 'bearing', 'boat', 'fuse', 'lever']) G.facts.add(f); G.choose('who', 'teo'); G.choose('why', 'birds'); G.report(); P.mine('report');")],
  alert: [1568, 882, play(96, { x: 1.3, y: 3.72, a: rad(25), p: 0 })], chart: [1568, 882, play(82, { x: 5.4, y: 4.0, a: rad(-13), p: 0 })], lamp: [1568, 882, play(74, { x: 4.6, y: 4.2, a: rad(86), p: rad(4) })], out: [1568, 882, play(82.5, { x: 5.6, y: 4.6, a: rad(82), p: rad(2) })],
  /* the two panels from straight in front of them, to compare them flat */
  alertflat: [1568, 882, play(96, front("ALERT", 1.45), "P.eye = 1.52;")], chartflat: [1568, 882, play(82, front("CHART", 1.05), "P.eye = 1.5;")],
  sign: [1568, 882, "document.getElementById('name').value = 'Mara Sol';"], lampdoor: [1568, 882, play(30, { x: 1.4, y: 3.2, a: rad(90), p: 0 }, "G.open = false;")], hall: [1568, 882, play(60.5, { x: -1.6, y: .8, a: rad(28), p: 0 })], radio: [1568, 882, play(64, { x: 0, y: 7.2, a: rad(62), p: 0 })], fuse: [1568, 882, play(47, { x: -.6, y: 8.0, a: rad(-52), p: 0 })],
  page: [1440, 900, play(14, { x: -5.0, y: 1.9, a: rad(-62), p: 0 }), true], "page-sign": [1440, 900, "", true], phone: [360, 740, play(14, { x: -5.0, y: 1.9, a: rad(-62), p: 0 }), true], "phone-sign": [360, 740, "", true], "phone-file": [360, 740, play(37, { x: -1.35, y: 2.7, a: rad(-9), p: 0 }, "G.do(G.act); P.changed(); document.getElementById('icon-0').click();"), true], "phone-map": [360, 740, play(70, { x: 0, y: 2, a: 0, p: 0 }, "P.mine('map');"), true], "phone-report": [360, 740, play(70, { x: 0, y: 2, a: 0, p: 0 }, "for (const f of ['birds', 'bearing', 'boat', 'fuse', 'lever']) G.facts.add(f); P.mine('report');"), true],
};
/* real time, real keys: sign in, bring the traces back, follow Ada, hold, go back, walk */
async function visit({ send, run, open, problems }, sleep) {
  const CODES = { Enter: ["Enter", 13], " ": ["Space", 32] }, send1 = (type, key) => send("Input.dispatchKeyEvent", { type, key, code: CODES[key]?.[0] ?? "Key" + key.toUpperCase(), windowsVirtualKeyCode: CODES[key]?.[1] ?? key.toUpperCase().charCodeAt(0), text: type === "keyDown" ? (key === "Enter" ? "\r" : key) : undefined }), press = async (key, ms = 60) => { await send1("keyDown", key); await sleep(ms); await send1("keyUp", key); }, state = () => run("(() => { const g = PETJADA.G; return [g.stage, g.mode, +g.t.toFixed(1), g.zone, g.me.x.toFixed(2), g.me.y.toFixed(2)].join(' '); })()"), shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(outDir, `cap_visit-${n}.png`), Buffer.from(s.data, "base64")); console.log("visit", n, await state()); };
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 1, mobile: false }); await open("/tacoma-ar/"); await sleep(800); await press("Enter"); await sleep(3500); await shot(1); await press("Enter"); await sleep(3500); await shot(2); await sleep(4500); await press("3"); await shot(3); await run("PETJADA.G.seek(24)"); await sleep(12000); await shot(4); await press(" "); await sleep(700); await shot(5); await press("q", 900); await sleep(200); await shot(6); await press("s", 900); await shot(7); await press("c"); await sleep(400); await shot(8);
}
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    if (wanted[0] === "visit") { await visit({ send, run, open, problems }, sleep); console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0; return; }
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.PETJADA_HOLD = true;" });   // no loop: only the pictures that are asked for
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [width, height, script, page] = STATES[name]; await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 640 }); await open("/tacoma-ar/"); await run("document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 60)))");
      await run(page ? calm : bare); await sleep(80);
      const ms = await run(`(() => { const q = performance.now(), P = window.PETJADA, G = P.G; ${script} document.activeElement.blur(); P.settle(); P.draw(); P.draw(); return Math.round(performance.now() - q); })()`); await sleep(120);
      if (PLACES[name]) { const q = PLACES[name], r = typeof q === "function" ? q() : await run(`(() => { const r = document.querySelector("${q}").getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`); const file = path.join(outDir, "places.txt"), old = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter((l) => l && !l.startsWith(name + " ")) : []; fs.writeFileSync(file, [...old, `${name} ${r.join(" ")}`].join("\n") + "\n"); }
      const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const shot = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(shot.data, "base64")); console.log(name, ms, "ms");
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  });
})();
