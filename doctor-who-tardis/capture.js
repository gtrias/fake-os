"use strict";
/* Captures of VOLVELLE in headless Chrome: node doctor-who-tardis/capture.js <out-dir> [state …]
   --play <out-dir>: the whole evening with real keys and real time, without the hooks (about a minute). */
const fs = require("node:fs"), path = require("node:path"), play = process.argv[2] === "--play", [out, ...wanted] = process.argv.slice(play ? 3 : 2);
if (!out) { console.error("usage: node capture.js [--play] <out-dir> [state …]"); process.exit(2); }
const go = (d, step, beat = 0) => `V.set(${JSON.stringify(d)}); V.g.step = ${step}; V.go(); V.skip(); for (let i = 0; i < ${beat}; i++) V.onward(V.words.beat(V.g).pick?.findIndex((p) => p.right) > 0 ? 1 : 0); V.step(6);`, D = { bench: { a: "house", rel: "by", b: "water", hour: 6, rings: 0 }, yard: { a: "house", rel: "by", b: "tree", hour: 7, rings: 1 }, first: { a: "house", rel: "in", b: "water", hour: 4, rings: 0 } };
const STATES = {
  "s1-rest": "V.step(.2);", "s1-joined": `V.set(${JSON.stringify(D.bench)}); V.step(3);`, "s1-rings": `V.set({ a: "tree", rel: "in", b: "hill", hour: 7, rings: 3 }); V.step(3);`, "s1-house": `V.set({ a: "hill", rel: "in", b: "house", hour: 2, rings: 1 }); V.step(3);`, "s1-tree": `V.set({ a: "water", rel: "in", b: "tree", hour: 1, rings: 2 }); V.step(3);`, "s1-leave": "V.go(); V.step(.7);",
  "s2-rest": "V.show('window'); V.step(.2);", "s2-way": "V.go(); V.step(1.9);", "s2-paint": "V.go(); V.step(4.4);", "s2-first": go(D.first, 0), "s2-bench": go(D.bench, 1, 1), "s2-yard": go(D.yard, 2, 1), "s2-plant": go(D.bench, 3, 2),
};
const WHOLE = { "page-start": "", "page-slate": go(D.first, 0, 1) + "V.onward(); V.step(1);", "page-bench": go(D.bench, 1, 2), "page-pick": go(D.yard, 2, 2), "page-end": go(D.bench, 3, 2) + "V.onward(); V.step(2);", "small-start": "", "small-slate": go(D.first, 0, 1) + "V.onward(); V.step(1);", "small-bench": go(D.bench, 1, 2), "small-pick": go(D.yard, 2, 2), "small-end": go(D.bench, 3, 2) + "V.onward(); V.step(2);" };

async function evening({ send, run, open, problems }, sleep) {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open("/doctor-who-tardis/");
  const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5) + " s ", ...a), key = async (k, modifiers = 0) => { const p = { key: k, code: /\d/.test(k) ? "Digit" + k : k, modifiers, windowsVirtualKeyCode: { Enter: 13 }[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(120); }, see = () => run(`({ goal: goal.textContent, say: say.textContent, read: read.textContent, act: act.textContent, focus: document.activeElement.id || document.activeElement.textContent || document.activeElement.ariaLabel, out: !window.hidden && !document.getElementById("window").hidden })`), shot = async (n) => fs.writeFileSync(path.join(out, `play-${n}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  const arrive = async () => { for (let i = 0; i < 200; i++) { const s = await see(); if (s.out && !/Arrive/.test(s.act)) return log("arrived:", s.say); await sleep(100); } throw new Error("never arrived"); }, on = async (n) => { for (let i = 0; i < n; i++) { await key("Enter"); const s = await see(); log(s.goal, "|", s.say, "|", s.read, "| focus:", s.focus); } };
  log((await see()).say, "| focus:", (await see()).focus); await key("Enter"); await sleep(1800); await shot("way"); await arrive(); await sleep(3500); await shot("first"); await on(2); for (const k of ["3", "5", "5"]) await key(k); await key("h"); log("hint:", (await see()).say); await key("g"); await arrive(); await sleep(3500); await shot("bench"); await on(4); await key("2"); await key("5"); await key("6"); await key("h"); log("hint:", (await see()).say); await key("g"); await arrive(); await sleep(3500); await on(2); await key("Tab"); await on(2); await shot("yard");
  for (const k of ["2", "2", "2"]) await key(k); for (let i = 0; i < 12; i++) { await key("h"); const s = (await see()).say; log("hint:", s); if (/right\. Press/.test(s)) break; await key(/sign that/.test(s) ? (/left one/.test(s) ? "1" : "2") : /side by side/.test(s) ? "3" : /ring\b/.test(s) ? "6" : "5"); } await key("g"); await arrive(); await sleep(3000); await on(3); await shot("end"); console.log(problems);
}

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    const { send, run, open, problems } = kit; await send("Emulation.setFocusEmulationEnabled", { enabled: true }); if (play) return evening(kit, sleep); const all = { ...STATES, ...WHOLE };
    for (const id of wanted.length ? Object.keys(all).filter((k) => wanted.some((w) => k.startsWith(w))) : Object.keys(all)) {
      const whole = id in WHOLE, small = id.startsWith("small-"), second = id.startsWith("s2"); await send("Emulation.setDeviceMetricsOverride", { width: small ? 360 : whole ? 1280 : 1800, height: small ? 740 : whole ? 800 : 1300, deviceScaleFactor: 1, mobile: small });
      await open("/doctor-who-tardis/"); await run(`(() => { const V = VOLVELLE; V.hold(); WINDOW.nebula(); ${all[id]} V.step(.1); if (!${whole}) document.activeElement.blur(); })()`); await sleep(120); const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(id, "sideways", over);
      const box = whole ? null : await run(`(() => { const r = document.querySelector("#${second ? "window" : "drawing"}").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 }; })()`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, ...(box ? { clip: box } : small ? { clip: { x: 0, y: 0, width: 360, height: await run("document.documentElement.scrollHeight"), scale: 1 } } : {}) }); fs.writeFileSync(path.join(out, id + ".png"), Buffer.from(shot.data, "base64")); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
