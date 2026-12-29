"use strict";
/* Captures of SLACKWATER in headless Chrome: node hardspace-shipbreaker-visor/capture.js <out-dir> [state …]
   --play <out-dir>: a whole visit with real keys and real time, without the hooks (some minutes on a busy machine). */
const fs = require("node:fs"), path = require("node:path"), play = process.argv[2] === "--play", [out, ...wanted] = process.argv.slice(play ? 3 : 2), URL = "/hardspace-shipbreaker-visor/";
if (!out) { console.error("usage: node capture.js [--play] <out-dir> [state …]"); process.exit(2); }
const known = "g.sounded = true; for (const j of SHIP.JOINTS) g.known[j] = true;", empty = known + "for (const l of SHIP.LINES) { g.level[l] = 0; g.open[l] = true; }";
/* what is changed in the rules, then what is done, and the seconds that pass */
const STATES = {
  "visor": ["g.skin = 10; g.clock = 90;", "", 2], "visor-start": ["", "", 2], "aim": [known + "g.skin = 10; g.clock = 42;", "S.target('port')", 4], "cutting": [known + "g.level.air = 0; g.skin = 10; g.clock = 92; g.heat = .2;", "S.target('plate'); S.step(3); S.press()", 1.7],
  "sounder-lines": ["g.clock = 30;", "S.raise(true, 'lines'); Object.assign(S.to, { dist: 6.6, yaw: -46, pitch: 24 })", 4], "sounder-frame": ["g.clock = 15;", "S.raise(true, 'frame'); S.target('tail')", 4], "sounder-loose": ["g.clock = 182;", "S.raise(true, 'loose'); S.target('box')", 4], "sounder-card": ["g.clock = 540;", "S.raise(true, 'lines'); S.target('core')", 4], "sounder-hollow": [known + "g.level.fuel = 0; g.open.fuel = true; g.level.core = 0;", "S.raise(true, 'lines'); S.target('starboard')", 4],
  "aim-valve": [known, "S.target('air')", 4], "aim-core": [known, "S.target('core')", 4], "aim-tail": [known, "S.target('tail')", 4], "aim-lantern": [known, "S.target('lantern')", 4], "aim-breaker": [known, "S.target('power')", 4], "aim-fuel": [known, "S.target('fuel')", 4], "aim-cool": [known, "S.target('cool')", 4],
  "box": [empty + "g.cut.plate = 1; g.away.plate = 1;", "S.target('box')", 4], "flight": [empty + "g.cut.port = .999;", "S.target('port'); S.step(3); S.press()", 3], "burst": [known + "g.cut.port = .97;", "S.target('port'); S.step(3); S.press()", .35], "after": [empty + "for (const j of SHIP.JOINTS) { g.cut[j] = 1; g.away[j] = 1; } g.box = 'taken';", "S.target(null)", 4]
};
const WHOLE = { "page-start": STATES["visor-start"], "page-sounder": STATES["sounder-card"], "page-board": [known + "g.cut.plate = 1; g.away.plate = 1; g.box = 'taken';", "S.show('board')", .2], "page-end": [empty + "g.owner = 'Ruben Aske';", "S.show('end')", .2], "small-start": STATES["visor-start"], "small-aim": STATES.aim, "small-cutting": STATES.cutting, "small-sounder": STATES["sounder-lines"], "small-card": STATES["sounder-card"], "small-board": [known + "g.cut.plate = 1; g.away.plate = 1; g.box = 'taken';", "S.show('board')", .2] };

async function visit({ send, run, open, problems }, sleep) {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open(URL); const t0 = Date.now();
  const see = () => run(`({ goal: goal.textContent, note: note.textContent, act: document.getElementById("do").textContent, aim: SLACKWATER.aim, tab: SLACKWATER.tab, panel: SLACKWATER.panel, focus: document.activeElement.id || document.activeElement.textContent, fine: SLACKWATER.fine, drawn: SLACKWATER.drawn, moving: SHIP.moving(SLACKWATER.g), over: SLACKWATER.g.over })`), log = (s) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6) + " s", s.goal, "|", s.note, "|", s.act, "| focus:", s.focus, "| scale", s.fine.toFixed(2), s.drawn);
  const key = async (k) => { const p = { key: k, code: k, windowsVirtualKeyCode: { Enter: 13, Tab: 9 }[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(700); const s = await see(); log(s); return s; };
  const shot = async (id) => { const r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(out, `play-${id}.png`), Buffer.from(r.data, "base64")); };
  let s = await key("Enter"), n = 0; await sleep(1500); await shot("sounder");
  for (; n < 90 && !s.over; n++) {                                         // what the help says, until everything is done
    if (s.panel === "board") { await shot("board"); while (s.panel) { s = await key("Enter"); await sleep(300); } continue; }
    s = await key("h"); if (s.panel) continue; if (/still running|Wait until|on its way|A moment/.test(s.note)) { await sleep(2500); s = await see(); continue; }
    s = await key("Enter"); if (s.act === "Cut" || s.act === "Cut without looking") s = await key("Enter"); await sleep(1500); if (n % 4 === 0) await shot(String(n)); while ((await see()).act === "Stop the torch") await sleep(500); s = await see();
  }
  await sleep(500); log(await see()); await shot("end"); console.log(problems);
}

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    const { send, run, open, problems } = kit; await send("Emulation.setFocusEmulationEnabled", { enabled: true }); if (play) return visit(kit, sleep); const all = { ...STATES, ...WHOLE };
    for (const id of wanted.length ? Object.keys(all).filter((k) => wanted.includes(k) || wanted.some((w) => w.endsWith("*") && k.startsWith(w.slice(0, -1)))) : Object.keys(all)) {
      const whole = id in WHOLE, small = id.startsWith("small-"), [rules, work, s] = all[id]; await send("Emulation.setDeviceMetricsOverride", { width: small ? 360 : whole ? 1280 : 1920, height: small ? 740 : whole ? 800 : 1229, deviceScaleFactor: small ? 2 : 1, mobile: small });
      await open(URL); await run(`(() => { const S = SLACKWATER; S.hold(); S.run((g) => { ${rules} }); ${work}; S.step(${s}); ${whole ? "" : "document.activeElement.blur();"} S.sharp(2); })()`); await sleep(80); const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(id, "sideways", over);
      const box = whole ? null : await run(`(() => { const r = document.getElementById("picture").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 }; })()`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, ...(box ? { clip: box } : small ? { clip: { x: 0, y: 0, width: 360, height: await run("document.documentElement.scrollHeight"), scale: 1 } } : {}) }); fs.writeFileSync(path.join(out, id + ".png"), Buffer.from(shot.data, "base64")); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
