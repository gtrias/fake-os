"use strict";
/* Captures of LATENT in headless Chrome: node fatal-frame-camera-obscura/capture.js <out-dir> [state …]
   --play <out-dir>: a whole visit with real keys and real time, without the hooks (a few minutes). */
const fs = require("node:fs"), path = require("node:path"), play = process.argv[2] === "--play", [out, ...wanted] = process.argv.slice(play ? 3 : 2);
if (!out) { console.error("usage: node capture.js [--play] <out-dir> [state …]"); process.exit(2); }
const at = (cam, room, id, charge, kept, more = "") => `g.cam = "${cam}"; g.both = ${cam === "b"}; g.kept = ${JSON.stringify(kept)}; L.travel("${room}"); L.lift(); L.update(); { const l = H.byId("${id}"); S.az = l.az + 1; S.el = l.el; } S.t = 3; L.step(.4); S.charge = ${charge}; L.step(.04); ${more}`;
const A5 = ["kettle", "umbrella", "horn", "bottle", "camera"], B3 = ["glasses", "broom"];
const STATES = {
  "s1-beads": "g.free = true; " + at("a", "kitchen", "kettle", .755, A5), "s1-gold": "g.free = true; " + at("b", "parlour", "glasses", 1, ["glasses", "broom", "lamp"], "L.step(1.2);"), "s1-gold-a": at("a", "hall", "umbrella", 1, ["kettle", "horn"], "L.step(1.2);"),
  "s1-start": at("a", "toproom", "camera", .2, ["kettle"]), "s1-broom": at("b", "kitchen", "broom", .5, ["glasses"]), "s1-lamp": at("b", "hall", "lamp", .95, B3), "s1-bottle": at("a", "parlour", "bottle", 1, [], "L.step(1.5);"),
  "s0-left": `L.travel("kitchen"); S.az = 30; L.step(.4);`, "s0-ahead": `L.travel("hall"); S.az = -5; L.step(.4);`, "s0-parlour": `L.travel("parlour"); S.az = 10; L.step(.4);`, "s0-toproom": `L.travel("toproom"); S.az = 0; L.step(.4);`, "s0-b": `g.cam = "b"; g.both = true; g.kept = ["kettle","umbrella","horn","bottle","camera"]; L.travel("parlour"); S.az = 0; L.step(.4);`,
  "s1b-flash": at("a", "hall", "umbrella", 1, [], "L.step(.5); L.act(); L.step(.05);"),
  ...Object.fromEntries([["kettle", "a", "kitchen"], ["umbrella", "a", "hall"], ["horn", "a", "parlour"], ["bottle", "a", "parlour"], ["camera", "a", "toproom"], ["glasses", "b", "parlour"], ["broom", "b", "kitchen"], ["lamp", "b", "hall"]].map(([id, cam, room]) => ["s1b-" + id, at(cam, room, id, 1, [], "L.act(); L.step(.6);")])),
};
const WHOLE = { start: "", raised: at("a", "kitchen", "kettle", .4, []), gold: at("a", "kitchen", "kettle", 1, [], "L.step(1);"), print: at("a", "kitchen", "kettle", 1, [], "L.act(); L.step(.6);"), end: `g.cam = "b"; g.both = true; g.kept = H.LIGHTS.filter((l) => l.id !== "lamp").map((l) => l.id); L.travel("hall"); L.lift(); g.print = { id: "lamp", title: "The lamp in the window" }; L.act(); L.step(.5);` };

async function visit({ send, run, open, problems }, sleep) {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open("/fatal-frame-camera-obscura/");
  const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6) + " s ", ...a), VK = { Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
  const down = (k) => send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: VK[k], text: k === "Enter" ? "\r" : undefined }), up = (k) => send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: VK[k] });
  const see = () => run(`({ goal: goal.textContent, say: say.textContent, read: read.textContent, act: act.textContent, focus: document.activeElement.id, now: act.className })`), shot = async (n) => fs.writeFileSync(path.join(out, `play-${n}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  const press = async (k, ms = 60) => { await down(k); await sleep(ms); await up(k); }; let last = "", n = 0;
  for (let i = 0; i < 500; i++) { /* a visitor who only reads the page: the lamp, the hint, the button */
    const s = await see(); if (s.goal + s.say !== last) { last = s.goal + s.say; log(s.goal, "|", s.say, "|", s.act); } if (/until Friday/.test(s.goal)) { await shot("end"); break; }
    if (/^Take/.test(s.act)) {
      if (s.now) { await shot(`gold-${n}`); await press("Enter"); await sleep(700); await shot(`print-${n++}`); continue; }
      if (/on the left/.test(s.read)) await press("ArrowLeft", 260); else if (/on the right/.test(s.read)) await press("ArrowRight", 260); else if (!/beads/.test(s.read)) { await run(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "h", bubbles: true }))`); const h = (await see()).say, k = /left/.test(h) ? "ArrowLeft" : /right/.test(h) ? "ArrowRight" : null; if (k) await press(k, 90); else await sleep(400); }
      await sleep(120);
    } else { await sleep(350); await press("Enter"); await sleep(400); }
  }
  log("focus:", (await see()).focus, "pictures:", n, "problems:", problems);
}

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    const { send, run, open, problems } = kit; await send("Emulation.setFocusEmulationEnabled", { enabled: true }); if (play) return visit(kit, sleep);
    const all = { ...STATES, ...Object.fromEntries(Object.entries(WHOLE).flatMap(([k, v]) => [["page-" + k, v], ["small-" + k, v]])) };
    for (const id of wanted.length ? Object.keys(all).filter((k) => wanted.some((w) => k.startsWith(w))) : Object.keys(all)) {
      const whole = /^(page|small)-/.test(id), small = id.startsWith("small-"); await send("Emulation.setDeviceMetricsOverride", { width: small ? 360 : whole ? 1280 : 1920, height: small ? 740 : whole ? 800 : 1400, deviceScaleFactor: small ? 2 : 1, mobile: small });
      await open("/fatal-frame-camera-obscura/"); await run(`(async () => { const L = LATENT, { S, g, H } = L; L.hold(); L.full(); ${all[id]} for (let i = 0; i < 200 && !(L.ready && [...document.images].every((x) => x.hidden || x.complete)); i++) await new Promise((r) => setTimeout(r, 50)); L.draw(); if (!${whole}) document.activeElement.blur(); })()`); await sleep(150);
      const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(id, "sideways", over); const box = whole ? { x: 0, y: 0, width: small ? 360 : 1280, height: small ? await run("document.documentElement.scrollHeight") : 800, scale: 1 } : await run(`(() => { const r = document.getElementById("stage").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 }; })()`);
      fs.writeFileSync(path.join(out, id + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: box })).data, "base64")); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
  process.exit(process.exitCode ?? 0);
})().catch((e) => { console.error(e); process.exit(1); });
