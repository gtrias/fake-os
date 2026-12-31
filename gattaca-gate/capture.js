"use strict";
/* Captures of STRANDLINE in headless Chrome: node gattaca-gate/capture.js <out-dir> [state …]     (a * at the end of a name takes all that begin so)
   --play <out-dir>: a whole visit with real keys and real time, without the hooks. */
const fs = require("node:fs"), path = require("node:path"), playing = process.argv[2] === "--play", [out, ...wanted] = process.argv.slice(playing ? 3 : 2), URL = "/gattaca-gate/";
if (!out) { console.error("usage: node capture.js [--play] <out-dir> [state …]"); process.exit(2); }
const busy = (what, t) => `busy: { what: "${what}", t: ${t}, all: RULES.TIME.${what} }`, set = (s) => `S.set({ ${s} });`;
/* s…: only the picture; the others: the page */
const FILM = [1280, 720], PAGE = [1280, 800], PHONE = [360, 740], CARD = set('at: "assay", card: "tobias", says: "tobias"') + "S.run = 1;", END = set('at: "registry", card: "wren", says: "wren", over: true, done: RULES.STATIONS.slice(), note: RULES.TEXT.end') + "S.run = 1;";
const STATES = {
  "s1-card": [FILM, CARD], "s1-refused": [FILM, set('at: "assay", card: "wren", says: "wren"')], "s1-registry": [FILM, END], "s1-search": [FILM, set(`at: "registry", hair: "own", ${busy("ask", .5 + 15.5 / 24)}`)], "s1-wand": [FILM, set('at: "wand", card: "tobias"') + "S.run = 1;"], "s1-wand-green": [FILM, set(`at: "wand", hair: "lent", ${busy("read", .8 + 14.5 / 24)}`)], "s1-wand-whole": [FILM, set(`at: "wand", hair: "lent", ${busy("read", .6)}`)], "s1-wand-idle": [FILM, set('at: "wand"')],
  ...Object.fromEntries([3, 5, 9, 10, 14, 15, 19, 21, 25, 35, 39, 41].map((n) => ["roll-" + String(n).padStart(2, "0"), [FILM, set(`at: "assay", ready: true, ${busy("analyse", 2.4 + (n + .5) / 24)}`)]])),
  "s2-gate": [FILM, set(busy("press", 3.2)) + 'S.g.light = "green"; S.step(.001);'], "s2-red": [FILM, set(`sample: "own", ${busy("press", 3.2)}`) + 'S.g.light = "red"; S.step(.001);'], "s2-idle": [FILM, set("")], "s2-needle": [FILM, set(busy("press", 1.5))],
  "s3-deck": [FILM, set(`at: "assay", ${busy("drip", 2.75)}`)], "s3-idle": [FILM, set('at: "assay"')], "s3-pan": [FILM, set(`at: "assay", ready: true, ${busy("analyse", 1.5)}`)], "s4-desk": [FILM, set('at: "desk"')], "s4-sweep": [FILM, set(`at: "desk", ${busy("sweep", 1.2)}`)], "s4-left": [FILM, set('at: "desk", swept: true, ready: true, hair: "lent"')], "s4-own": [FILM, set('at: "desk", swept: true, ready: true, hair: "own", sample: "own"')],
  "page-start": [PAGE, ""], "page-card": [PAGE, CARD], "page-desk": [PAGE, set('at: "desk", note: RULES.TEXT.desk, done: ["gate", "assay"], says: "tobias"')], "page-end": [PAGE, END], "page-wide": [[1920, 1080], CARD], "page-low": [[1000, 540], CARD],
  "phone-start": [PHONE, ""], "phone-deck": [PHONE, set('at: "assay", note: RULES.TEXT.assay, says: "tobias"')], "phone-card": [PHONE, CARD], "phone-desk": [PHONE, set('at: "desk", note: RULES.TEXT.desk')], "phone-wand": [PHONE, set('at: "wand", card: "tobias"')], "phone-end": [PHONE, END]
};
async function play({ send, run, open, problems }, sleep) {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open(URL); const t0 = Date.now();
  const now = () => run(`({ act: document.getElementById("do").textContent, wait: document.getElementById("do").getAttribute("aria-disabled") === "true", note: note.textContent, says: says.textContent, over: STRANDLINE.g.over, drawn: STRANDLINE.drawn })`);
  let s = await now(); for (let n = 0; n < 40 && !s.over; n++) {
    console.log(((Date.now() - t0) / 1000).toFixed(1) + " s", s.act, "|", s.says, "|", s.note, "| drawn", s.drawn); const p = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: "\r" }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p });
    do { await sleep(150); s = await now(); } while (s.wait); await sleep(1200);
  }
  console.log(((Date.now() - t0) / 1000).toFixed(1) + " s", s, problems);
}
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    if (playing) return play(kit, sleep); const { send, run, open, problems } = kit; let size = "";
    for (const id of Object.keys(STATES).filter((k) => !wanted.length || wanted.some((w) => w.endsWith("*") ? k.startsWith(w.slice(0, -1)) : k === w))) {
      const [[width, height], work] = STATES[id], phone = width < 700, film = /^(s\d|roll)/.test(id); await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone }); await open(URL);
      if (film) await run(`(() => { document.querySelector(".site-bar").hidden = true; document.getElementById("desk").hidden = true; })()`);
      await run(`(async () => { const S = STRANDLINE; await S.ready(); S.hold(); ${work} await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); })()`); const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(id, "sideways", over);
      const h = await run("document.documentElement.scrollHeight"), shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: phone ? h : height, scale: 1 } }); fs.writeFileSync(path.join(out, id + ".png"), Buffer.from(shot.data, "base64")); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
