"use strict";
/* Captures of MAINSPRING in headless Chrome: node fnaf-security-office/capture.js <out-dir> [state …]
   --play <out-dir>: one night with real keys and real time, without the hooks (about four minutes).  */
const fs = require("node:fs"), path = require("node:path"), play = process.argv[2] === "--play", [out, ...wanted] = process.argv.slice(play ? 3 : 2);
if (!out) { console.error("usage: node capture.js [--play] <out-dir> [state …]"); process.exit(2); }
const at = (cam, t, more = "") => `M.begin(); M.camera(${cam}); M.G.t = ${t}; ${more} M.step(.6);`, office = (t, pan, more = "") => `M.begin(); M.G.t = ${t}; M.flip(); ${more} M.look(${pan}); M.step(.5);`;
const STATES = {
  "s1-moon": at(4, 20, "M.G.battery = 96;"), "s1-passage": at(6, 72, "M.G.battery = 83;"), "s1-long": at(2, 45, "M.G.battery = 75;"), "s1-end": at(7, 60, "M.G.battery = 73;"), "s1-first": "", "s1-cut": at(4, 20, "M.camera(9); "),
  ...Object.fromEntries([...Array(11)].map((_, i) => [`with-${i + 1}`, at(i + 1, 5 + i * 18.5 + 6)])), ...Object.fromEntries([...Array(11)].map((_, i) => [`after-${i + 1}`, at(i + 1, 5 + i * 18.5 + 15)])), ...Object.fromEntries([...Array(11)].map((_, i) => [`before-${i + 1}`, at(i + 1, 1)])),
  "s2-left": office(125, -1, "M.G.lampL = true; M.G.battery = 35;"), "s2-right": office(20, 1, "M.G.lampR = true; M.G.battery = 87;"), "s2-middle": office(20, 0), "s2-shut-left": office(118, -1, "M.G.doorL = M.G.lampL = true;"), "s2-shut-right": office(212, 1, "M.G.doorR = M.G.lampR = true;"), "s2-wait": office(212, 1, "M.G.lampR = true;"), "s2-dark": office(100, 0, "M.G.battery = .01;"),
  "end": office(212, 1, "M.G.lampR = true;") + "M.step(8);", "end-dark": office(150, 1, "M.G.battery = .01;") + "M.step(16);", "over": office(212, 1, "M.G.lampR = true;") + "M.step(8); document.querySelector('.ending').click();",
};
const WHOLE = { "page-start": "", "page-night": at(2, 28), "page-office": office(125, -1, "M.G.lampL = true;"), "page-end": STATES.end, "small-start": "", "small-monitor": at(2, 28), "small-office-left": office(125, -1, "M.G.lampL = true;"), "small-office-right": office(212, 1, "M.G.lampR = true;"), "small-office-middle": office(20, 0), "small-end": STATES.end };

async function night({ send, run, open, problems }, sleep) {
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `const real = document.getElementById; window.noHooks = true;` }); await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open("/fnaf-security-office/");
  const VK = { Enter: 13, " ": 32, ArrowDown: 40, ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38 }, t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + " s ", ...a), key = async (k) => { const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(60); }, see = () => run(`({ goal: goal.innerText, say: say.innerText, h: h.textContent, pct: +pct.textContent, notes: [...document.querySelectorAll("#notes li")].filter((e) => e.innerText.trim()).length, focus: document.activeElement.id || document.activeElement.ariaLabel || document.activeElement.innerText })`);
  const shot = async (n) => fs.writeFileSync(path.join(out, `play-${n}.jpg`), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 85 })).data, "base64")), until = async (f, ms, what) => { for (let i = 0; i < ms / 250; i++) { const v = await see(); if (f(v)) return v; await sleep(250); } throw new Error("never came: " + what); };
  log("focus:", (await see()).focus); await key("Enter"); let v; for (const [room, wait] of [["1", 7e3], ["2", 18e3], ["3", 22e3]]) { await key(room); await sleep(wait); await key("n"); v = await see(); log(room, v.say, v.h, v.pct + "%"); } await shot("1"); for (const r of ["3", "1", "2"]) { await key(r); await key("Enter"); log(r, (await see()).say); } await key("h"); log("hint:", (await see()).say);
  for (const [room, hour] of [["6", "3 AM"], ["7", "3 AM"], ["9", "4 AM"]]) { await until((x) => parseInt(x.h) >= parseInt(hour) && x.h !== "12 AM", 9e4, hour); await key(room); await sleep(room === "9" ? 14e3 : 11e3); for (let i = 0; i < 2; i++) await key("n"); log(room, (await see()).say, (await see()).pct + "%"); await key("h"); log("hint:", (await see()).say); } await shot("2"); await key(" ");
  await until((x) => /right door/.test(x.goal), 9e4, "the right door"); await key("h"); log("hint:", (await see()).say); await key("d"); log((await see()).say); await shot("3"); v = await until((x) => /come in/.test(x.goal), 1e4, "she comes in"); log(v.say, v.focus); await until((x) => x.h === "6 AM", 1e4, "six"); v = await see(); log(v.say, "| focus:", v.focus); await shot("4"); await key("Enter"); v = await see(); log(v.say, v.notes, "notes | focus:", v.focus); await shot("5"); console.log(problems);
}

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    const { send, run, open, problems } = kit; await send("Emulation.setFocusEmulationEnabled", { enabled: true }); if (play) return night(kit, sleep);
    const all = { ...STATES, ...WHOLE };
    for (const id of wanted.length ? Object.keys(all).filter((k) => wanted.some((w) => k.startsWith(w))) : Object.keys(all)) {
      const whole = id in WHOLE, small = id.startsWith("small-"); await send("Emulation.setDeviceMetricsOverride", { width: small ? 360 : whole ? 1440 : 1280, height: small ? 740 : whole ? 900 : 940, deviceScaleFactor: 1, mobile: small });
      await open("/fnaf-security-office/"); await run(`(async () => { await document.fonts.ready; const M = MAINSPRING; M.hold(); ${all[id]} if (!${whole}) { document.activeElement.blur(); document.getElementById("cut").style.transition = "none"; } await Promise.all([...document.images].filter((i) => i.src && !i.hidden).map((i) => i.decode().catch(() => 0))); })()`); await sleep(id.includes("end") || id === "over" ? 1900 : 450);
      const box = whole ? null : await run(`(() => { const r = stage.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height, scale: 1280 / r.width }; })()`), over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(id, "sideways", over);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, ...(box ? { clip: box } : small ? { clip: { x: 0, y: 0, width: 360, height: await run("document.documentElement.scrollHeight"), scale: 1 } } : {}) }); fs.writeFileSync(path.join(out, id + ".png"), Buffer.from(shot.data, "base64")); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
