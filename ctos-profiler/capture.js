"use strict";
/* Captures with headless Chrome, one browser for all states. States come from window.FANALER (not part of the screen).
   Usage: node ctos-profiler/capture.js <out-dir> [state ...]   (default: every state) */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

/* Puts the evening at a second, at a camera, with somebody chosen; n: how long the card has been there. */
const at = (cam, t, id, n = 2, more = "") => `F.game.G.t = ${t}; S.cam = 1 - ${cam ? 1 : 0}; S.mode = 'look'; F.jump(${cam}); F.run(1.4); ${more}; F.tick(.001); F.choose(${JSON.stringify(id)}); F.run(${n}, 1 / 60); S.keys = false;`;
const aim = (id, yaw, pitch, fov) => `{ const g = F.game, q = g.byId['${id}'] ? g.where(g.byId['${id}']) : null, p = q ? [q.x, q.y, 1.6] : SQUARE.THINGS['${id}'], d = SQUARE.towards(S.v, p); S.v.yaw = d.yaw + ${yaw}; S.v.pitch = d.pitch + ${pitch}; S.v.fov = ${fov}; }`;
const STATES = {   /* script, width, height */
  "street": [""],
  "card": [at(0, 40, "wray", 2, aim("wray", 0, -.05, .7))],
  "decode": [at(1, 30, "pim", .33, aim("pim", .1, -.08, .5))],
  "phone": [at(0, 12.6, "edda", .9, aim("edda", -.12, -.07, .72)) + "F.deed('read'); F.run(.7);"],
  "camera": [at(2, 40, "brandt")],
  "cam1": [at(1, 40, null)], "cam3": [at(3, 40, null)], "cam4": [at(4, 40, null)], "cam5": [at(5, 40, null)], "cam6": [at(6, 40, null)],
  "object": [at(6, 40, "cabinet", 2, aim("cabinet", .1, 0, .5))],
  "shut": [at(5, 40, "phone")],
  "jump-a": ["F.game.G.t = 40; F.jump(1); F.run(.2, 1 / 60);"], "jump-b": ["F.game.G.t = 40; F.jump(1); F.run(.5, 1 / 60);"], "jump-c": ["F.game.G.t = 40; F.jump(3); F.run(.8, 1 / 60);"],
  "net": ["F.enterNet(); F.run(1.4); F.turnNode(1); F.turnNode(1); F.run(.5); document.activeElement.blur();"],
  "town-a": ["F.game.G.open = true; S.home = 0; F.openEast(); F.run(2);"], "town-b": ["F.game.G.open = true; S.home = 0; F.openEast(); F.run(5.4);"],
  "ribbon": ["F.game.G.open = true; S.home = 0; F.openEast(); F.run(10.6);"],
  "map": ["F.openMap(); F.run(.1);"], "map-open": ["F.game.G.open = true; F.openMap(true); F.run(.1);"],
  "call": ["F.game.G.open = true; F.game.G.t = 30;" + at(5, 30, "phone") + "F.deed('act'); F.run(1);"],
  "talk": ["F.game.G.open = true; F.game.G.t = 30;" + at(5, 30, "phone") + "F.deed('act'); F.run(45);"],
  "end": ["for (const p of TEXTS.people.slice(0, 14)) F.game.look(p.id); F.game.read('edda'); F.game.G.t = 380; F.game.G.jumps = 9; F.game.G.cams = new Set([1, 5, 6]); F.finish();"],
  "small-street": ["", 360, 740], "small-phone": [at(2, 40, "brandt") + "F.deed('read'); F.run(1);", 360, 740], "small-net": ["F.enterNet(); F.run(1.4);", 360, 740], "small-map": ["F.openMap(); F.run(.1);", 360, 740], "small-call": ["F.game.G.open = true;" + at(5, 30, "phone") + "F.deed('act'); F.run(1);", 360, 740], "small-end": ["F.finish();", 360, 740],
};

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [script, width = 1920, height = 1125] = STATES[name], began = Date.now();
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 640 }); await open("/ctos-profiler/"); await sleep(200); await run(`(async () => { const F = window.FANALER, S = F.S; await document.fonts.ready; S.frozen = true; ${script} F.tick(.0001); })()`); await sleep(250);
      const box = await run("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, over: document.documentElement.scrollWidth - innerWidth }; })()"); if (box.over > 0) console.log(name, "sideways", box.over); delete box.over;
      await run("window.FANALER.tick(.0001)"); const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 90, clip: { ...box, scale: 1 } }); fs.writeFileSync(path.join(out, name + ".jpg"), Buffer.from(shot.data, "base64")); console.log(name, `${Date.now() - began} ms`, ...problems.splice(0));
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
