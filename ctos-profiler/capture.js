"use strict";
/* Captures with headless Chrome, one browser for all states. States come from window.LAMPLIGHTER (not part of the screen).
   Usage: node ctos-profiler/capture.js <out-dir> [state ...]   (default: every state)
          node ctos-profiler/capture.js <out-dir> --play        (one evening from a fresh visit, by keys alone; --draw paints it too, slowly) */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

/* Puts the evening at a second, at a camera, with somebody chosen; n: how long the card has been there. */
const at = (cam, t, id, n = 2, more = "") => `F.game.G.t = ${t}; S.cam = 1 - ${cam ? 1 : 0}; S.mode = 'look'; F.jump(${cam}); F.run(1.4); ${more}; F.tick(.001); F.choose(${JSON.stringify(id)}); F.run(${n}, 1 / 60); S.keys = false;`;
const aim = (id, yaw, pitch, fov) => `{ const g = F.game, q = g.byId['${id}'] ? g.where(g.byId['${id}']) : null, p = q ? [q.x, q.y, 1.6] : SQUARE.THINGS['${id}'], d = SQUARE.towards(S.v, p); S.v.yaw = d.yaw + ${yaw}; S.v.pitch = d.pitch + ${pitch}; S.v.fov = ${fov}; }`;
const STATES = {   /* script, width, height */
  "street": [""],
  "card": [at(0, 40, "wray", 2, aim("wray", 0, -.05, .7))],
  "decode": [at(1, 30, "ferro", .33, aim("ferro", .1, -.08, .5))],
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
  /* The browser takes the drawing away for a moment: the page makes it again. */
  "dropped": [`const c = document.getElementById("view"), old = F.view, x = old.gl.getExtension("WEBGL_lose_context"); await new Promise((done) => { c.addEventListener("webglcontextlost", () => setTimeout(() => x.restoreContext(), 50)); c.addEventListener("webglcontextrestored", () => setTimeout(done, 50)); x.loseContext(); });
    F.tick(.001); const p = new Uint8Array(1600); F.view.gl.readPixels(c.width >> 1, c.height >> 2, 20, 20, 6408, 5121, p); if (F.view === old || c.style.visibility || !p.some((v, i) => i % 4 < 3 && v > 8)) throw new Error("the drawing did not come back");`],
  "small-street": ["", 360, 740], "small-phone": [at(2, 40, "brandt") + "F.deed('read'); F.run(1);", 360, 740], "small-net": ["F.enterNet(); F.run(1.4);", 360, 740], "small-map": ["F.openMap(); F.run(.1);", 360, 740], "small-call": ["F.game.G.open = true;" + at(5, 30, "phone") + "F.deed('act'); F.run(1);", 360, 740], "small-end": ["F.finish();", 360, 740],
};

/* An evening as a visitor plays it: real keys, and nothing known but the words on the page. window.LAMPLIGHTER is not there.
   Time is the page's own: like app.js, it counts at most 0.1 s for a frame, so a slow machine plays the same evening. */
async function play({ send, run, open, problems }, sleep) {
  const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }; let keys = 0;
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `Object.defineProperty(window, "LAMPLIGHTER", { set() {}, get() { throw new Error("no hook here"); } }); { let last = 0; window.clock = 0; requestAnimationFrame(function f(now) { window.clock += Math.min(100, now - last || 16) / 1000; last = now; requestAnimationFrame(f); }); }` });
  if (!wanted.includes("--draw")) await send("Page.addScriptToEvaluateOnNewDocument", { source: require("./nogl.js") });
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 640, deviceScaleFactor: 1, mobile: false }); await open("/ctos-profiler/");
  const now = () => run("clock"), wait = async (s) => { const end = await now() + s; while (await now() < end) await sleep(40); };
  const key = async (name) => { keys++; const p = { key: name, code: name, windowsVirtualKeyCode: VK[name] || name.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: name === "Enter" ? "\r" : name.length === 1 ? name : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await wait(.25); };
  const see = () => run(`(() => { const t = (id) => { const e = document.getElementById(id); return e.checkVisibility() ? e.innerText.trim() : ""; }, l = [...document.querySelectorAll("#lines p")].filter((e) => e.checkVisibility()).map((e) => e.textContent); return { goal: t("goal"), hint: t("hinted"), hints: !!document.getElementById("hint").checkVisibility(), fact: l[1] || "", name: l[0] || "", acts: t("acts"), note: document.querySelector("#lines .note")?.textContent || "", map: !!t("map"), wires: !!t("net"), ribbon: t("ribbon"), end: [...document.querySelectorAll("#endlines p")].filter((e) => e.checkVisibility()).map((e) => e.textContent).join("\\n") }; })()`);
  const shot = async (name) => fs.writeFileSync(path.join(out, `play_${name}.jpg`), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 85 })).data, "base64"));
  const t0 = Date.now(), say = async (what) => { const t = await now(); console.log(`${String(Math.floor(t / 60)).padStart(2)}:${String(Math.floor(t % 60)).padStart(2, "0")}  ${what}`); };
  /* Arrow by arrow until a card says this; false if it goes round without it. */
  const find = async (fact) => { for (let i = 0; i < 45; i++) { if (fact.test((await see()).fact)) return true; await key("ArrowRight"); } return false; };
  const ask = async () => { await key("?"); await wait(2.5); const { hint } = await see(); await say(`hint: ${hint}`); return hint; };
  const until = async (test, s, what) => { for (const end = await now() + s; await now() < end; await wait(.3)) { const v = await see(); if (test(v)) return v; } throw new Error(`${what} did not come in ${s} s`); };

  /* 1. Look at people, read open phones, change camera when nobody is new, and never ask: hints come by themselves. */
  let v = await see(), goal = v.goal, heard = "", old = 0, asked = false; const met = new Set(); await say(`goal: ${goal}`); await shot("1_first");
  while (!/Bring them together/.test(v.goal)) {
    if (await now() > 900) throw new Error("nobody found in 15 minutes: " + v.goal);
    if (v.fact && !met.has(v.fact)) { met.add(v.fact); old = 0; await wait(2); if (/Read/.test((await see()).acts)) { await key("Enter"); await wait(2.5); v = await see(); if (/Dad/.test(v.note)) await say(`read: ${v.note}`); } else if (!asked && /Follow/.test(v.acts)) { asked = true; await key("h"); await wait(2.5); await say(`asked: ${(await see()).note}`); } } else old++;
    v = await see(); if (v.goal !== goal) { goal = v.goal; await say(`after ${met.size} cards, goal: ${goal}`); await shot("2_goal_" + met.size); continue; }
    if (v.hint && v.hint !== heard) await say(`hint, by itself: ${heard = v.hint}`);
    if (old >= 5) { old = 0; await key("c"); await wait(1.3); } else await key("ArrowRight"); v = await see();
  }
  /* 2. What to do is only known from the hints: a camera, a thing, a word. */
  const told = async (what) => { let h = ""; for (let i = 0; i < 3 && !what.test(h); i++) h = await ask(); if (!what.test(h)) throw new Error("the hints do not say it: " + what); const cam = /camera (\d)/i.exec(h)?.[1]; if (cam) { await key(cam); await wait(1.3); } return h; };
  await key("m"); if (!(await see()).map) throw new Error("no map"); await wait(3); await say("looked at the map"); await key("Escape");
  await told(/Follow/); if (!await find(/^Wires to the east/)) throw new Error("no cabinet"); await say("the grey cabinet"); await key("Enter"); await until((x) => x.wires, 5, "the wires"); await wait(3); await shot("3_wires");
  /* 3. The wires: what each ring opens is read from its label; the way through is thought out here. */
  const SIDE = ["up", "right", "down", "left"], STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]], rings = await run(`[...document.querySelectorAll("#nodes button")].map((b) => b.getAttribute("aria-label")).map((t) => { const m = /column (\\d), row (\\d): opens (.*), /.exec(t); return m && { c: +m[1], r: +m[2], open: m[3].split(" and ") }; }).filter(Boolean)`), at = (c, r) => rings.find((n) => n.c === c && n.r === r);
  const way = (c, r, from, done) => { const n = at(c, r); if (!n) return c === 4 && r === 2 ? [] : null; if (done.has(n)) return null; const has = n.open.map((o) => SIDE.indexOf(o)); for (let q = 0; q < 4; q++) { const now = has.map((s) => (s + q) % 4); if (!now.includes(from)) continue; const go = now.find((s) => s !== from), rest = way(c + STEP[go][0], r + STEP[go][1], (go + 2) % 4, new Set([...done, n])); if (rest) return [[n, q], ...rest]; } return null; };
  const plan = way(1, 2, 3, new Set()); if (!plan) throw new Error("no way through the wires"); let turns = 0;
  for (const [n, q] of plan) {
    for (let i = 0; i < 8; i++) { const m = await run(`/column (\\d), row (\\d)/.exec(document.activeElement.getAttribute("aria-label"))?.slice(1).map(Number)`); if (!m) throw new Error("the keyboard left the wires"); if (m[0] === n.c && m[1] === n.r) break; await key(m[0] < n.c ? "ArrowRight" : m[0] > n.c ? "ArrowLeft" : m[1] < n.r ? "ArrowDown" : "ArrowUp"); }
    for (let i = 0; i < q; i++) { await key("Enter"); await wait(.5); turns++; }
  }
  await say(`the wires are through, ${turns} turns`); v = await until((x) => /lamps/.test(x.ribbon), 20, "the opening"); await say("the ribbon"); await shot("4_ribbon"); await until((x) => x.map, 10, "the map"); await wait(3); await shot("5_map"); await key("Escape"); v = await see(); await say(`goal: ${v.goal}`);
  /* 4. The telephone and the lamp. */
  await told(/Call/); for (const [fact, name] of [[/^It still rings/, "telephone"], [/^It can blink/, "lamp"]]) { if (!await find(fact)) throw new Error("no " + name); await key("Enter"); await wait(2); await say(`${name}: ${(await see()).goal}`); }
  await shot("6_call"); v = await until((x) => x.end, 120, "the end"); await say("the last card:"); console.log(v.end.split("\n").map((l) => "         " + l).join("\n")); await shot("7_end");
  const t = await now(); console.log(`played in ${Math.floor(t / 60)} min ${Math.round(t % 60)} s of the page's time, ${keys} keys (${Math.round((Date.now() - t0) / 1000)} s on this machine)`, ...problems);
  if (problems.length) process.exitCode = 1;
}

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    if (wanted[0] === "--play") return play(kit, sleep); const { send, run, open, problems } = kit;
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [script, width = 1920, height = 1125] = STATES[name], began = Date.now();
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 640 }); await open("/ctos-profiler/"); await sleep(200); await run(`(async () => { const F = window.LAMPLIGHTER, S = F.S; await document.fonts.ready; S.frozen = true; ${script} F.tick(.0001); })()`); await sleep(250);
      const box = await run("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, over: document.documentElement.scrollWidth - innerWidth }; })()"); if (box.over > 0) console.log(name, "sideways", box.over); delete box.over;
      await run("window.LAMPLIGHTER.tick(.0001)"); const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 90, clip: { ...box, scale: 1 } }); fs.writeFileSync(path.join(out, name + ".jpg"), Buffer.from(shot.data, "base64")); console.log(name, `${Date.now() - began} ms`, ...problems.splice(0));
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
