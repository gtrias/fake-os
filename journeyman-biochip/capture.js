"use strict";
/* Captures of HINDSIGHT in headless Chrome: node journeyman-biochip/capture.js <out-dir> [state …]
   --play <out-dir>: a whole visit with real keys and real time, without the hooks (some minutes on a busy machine). */
const fs = require("node:fs"), path = require("node:path"), playing = process.argv[2] === "--play", [out, ...wanted] = process.argv.slice(playing ? 3 : 2), URL = "/journeyman-biochip/";
if (!out) { console.error("usage: node capture.js [--play] <out-dir> [state …]"); process.exit(2); }
const go = (to, more = "") => `H.run((g) => { g.met = true; ${to === "office" ? "" : `g.jump = { to: "${to}", left: .01 };`} }); H.step(.1); ${more}`;
/* the size of the page, then what is done */
const FRAME = [1280, 1081], PAGE = [1280, 800], WIDE = [1920, 1080], PHONE = [360, 740], STATES = {
  "s1-ferry": [FRAME, go("ferry", "H.aim('window');")], "s1-hut": [FRAME, go("hut", "H.aim('heater');")], "s1-station": [FRAME, go("station", "H.aim('slot1');")], "s1-office": [FRAME, go("office", "H.run((g) => { g.aim = 'stile'; }); H.look('stile', true);")],
  "s1b-rack": [FRAME, go("office", "H.aim('stile'); H.rackKey();")], "s1c-map": [FRAME, go("ferry", "H.aim('window'); H.chip('map');")], "s1c-guard": [FRAME, go("station", "H.aim('person'); H.chip('guard');")], "s1c-scan": [FRAME, go("station", "H.aim('slot3'); H.chip('scan');")], "s1c-guide": [FRAME, go("hut", "H.aim('recorder'); H.chip('guide');")],
  "s2-call": [FRAME, "H.call('start'); H.step(9);"], "s2-song": [FRAME, go("office", "H.run((g) => { g.mended = ['ferry', 'hut', 'station']; }); H.call('end'); H.step(5); H.press(); H.step(6);")], "s3-way": [FRAME, "H.run((g) => { g.jump = { to: 'ferry', left: 1.3 }; });"], "s3-net": [FRAME, "H.run((g) => { g.jump = { to: 'ferry', left: .55 }; });"],
  "page-start": [PAGE, ""], "page-look": [PAGE, go("ferry", "H.aim('jar'); H.press(); H.step(1.8); H.run((g) => { g.watch.left = .05; }); H.step(.1); H.run((g) => { g.watch.left = .05; }); H.look('person', true); H.step(.6);")], "page-hut-done": [PAGE, go("hut", "H.run((g) => { Object.assign(g.place, { heater: 'stowed', socket: 'tape', reels: true }); }); H.aim('recorder'); H.step(.4);")], "page-low": [PAGE, go("station", "H.run((g) => { g.charge = 14; g.place.door = 'open'; }); H.aim('door'); H.step(.6);")], "page-rack": [WIDE, go("station", "H.aim('slot1'); H.rackKey();")], "tablet-hut": [[820, 1100], go("hut", "H.aim('socket'); H.chip('map');")], "low-ferry": [[1000, 560], go("ferry", "H.aim('stand');")], "page-help": [PAGE, go("office", "H.run((g) => { g.mended = ['ferry']; }); H.call('help', RULES.next(H.g).say); H.step(9);")],
  "phone-start": [PHONE, ""], "phone-ferry": [PHONE, go("ferry", "H.aim('window');")], "phone-scan": [PHONE, go("station", "H.aim('slot1'); H.chip('scan');")], "phone-rack": [PHONE, go("hut", "H.aim('heater'); H.rackKey();")], "phone-call": [PHONE, "H.call('start'); H.step(1);"], "phone-map": [PHONE, go("hut", "H.aim('person'); H.chip('map');")], "phone-guide": [PHONE, go("hut", "H.aim('recorder'); H.chip('guide');")], "phone-guard": [PHONE, go("ferry", "H.aim('person'); H.chip('guard');")]
};
const NOW = `({ goal: goal.textContent, note: note.textContent, act: document.getElementById("do").textContent, wait: document.getElementById("do").getAttribute("aria-disabled") === "true", focus: document.activeElement.id || document.activeElement.textContent, at: HINDSIGHT.g.at, phase: HINDSIGHT.g.watch && HINDSIGHT.g.watch.phase, left: HINDSIGHT.g.watch && HINDSIGHT.g.watch.left, charge: HINDSIGHT.g.charge, mended: HINDSIGHT.g.mended.length, seen: HINDSIGHT.g.seen, over: HINDSIGHT.g.over, chat: !!HINDSIGHT.chat, drawn: HINDSIGHT.drawn })`;

async function play({ send, run, open, problems }, sleep) {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open(URL); const t0 = Date.now(); let n = 0;
  const key = async (k) => { const p = { key: k, code: k, windowsVirtualKeyCode: { Enter: 13, Tab: 9 }[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(250); const s = await run(NOW); console.log(((Date.now() - t0) / 1000).toFixed(0) + " s", k, "|", s.goal, "|", s.act, "|", s.note, "|", s.focus, s.charge.toFixed(0) + "%", "drawn " + s.drawn); return s; };
  const shot = async (id) => { const r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(out, `play-${id}.png`), Buffer.from(r.data, "base64")); };
  let s = await run(NOW); for (; n < 160 && !s.over; n++) {
    if (s.chat || s.at === "office") { while (s.wait && s.chat) { await sleep(600); s = await run(NOW); } if (s.chat) { await shot(`call-${n}`); s = await key("Enter"); continue; } }
    s = await run(NOW); if (/stepping/i.test(s.act)) { await sleep(400); continue; } if (/RETURN/.test(s.note)) { await shot(`done-${s.mended}`); s = await key("r"); continue; }
    if (s.at !== "office" && (s.phase !== "away" || s.left < 3)) { await sleep(500); continue; }
    s = await key("h"); if (s.chat) s = await key("Enter"); s = await key("Enter"); if (s.at !== "office" && !s.chat) await shot(`act-${n}`); while (/^Stop/.test(s.act)) { await sleep(250); s = await run(NOW); }
  }
  console.log(s, problems);
}
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    const { send, run, open, problems } = kit; await send("Emulation.setFocusEmulationEnabled", { enabled: true }); if (playing) return play(kit, sleep);
    for (const id of Object.keys(STATES).filter((k) => !wanted.length || wanted.some((w) => w.endsWith("*") ? k.startsWith(w.slice(0, -1)) : k === w))) {
      const [[width, height], work] = STATES[id], frame = /^s\d/.test(id), phone = width < 700; await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone }); await open(URL);
      await run(`(async () => { const H = HINDSIGHT; await H.ready(); H.hold(); ${work} H.step(1.2 * !H.g.jump); if (${frame}) document.activeElement.blur(); })()`); await sleep(420); const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(id, "sideways", over);
      const clip = await run(`(() => { const r = document.getElementById("${frame ? "visor" : "goal"}").getBoundingClientRect(); return ${frame ? "{ x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 }" : `{ x: 0, y: 0, width: ${width}, height: ${phone ? "document.documentElement.scrollHeight" : height}, scale: 1 }`}; })()`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip }); fs.writeFileSync(path.join(out, id + ".png"), Buffer.from(shot.data, "base64")); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
