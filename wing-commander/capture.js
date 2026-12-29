// Captures of TERNLINE in headless Chrome:
//   node wing-commander/capture.js <out-dir> [state …]        the page in each state, 1440 x 900 or 360 x 740
//   node wing-commander/capture.js <out-dir> --compare        each frame beside the tribute, 4:3
//   node wing-commander/capture.js <out-dir> --play [short|long]   a whole first visit with real keys and real time
"use strict";
const fs = require("node:fs"), path = require("node:path");
const [out, ...rest] = process.argv.slice(2); if (!out) { console.error("usage: node wing-commander/capture.js <out-dir> [state …] [--compare] [--play [short|long]]"); process.exit(2); }
const open = `T.act("launch"); T.skip(2);`;
const ice = `${open} G.phase = "tallow"; G.at = G.t - 5; G.done.wick = 1; G.answers.kettle = 0; G.lines.length = 0; G.me.p = [-8300, 60, -5000]; G.me.yaw = 3.02; G.me.speed = 320; G.me.command = 320; G.sis.p = [-8250, 40, -5300]; T.skip(4);`;
const home = `${ice} G.phase = "choose"; G.lines.length = 0; G.talk = G.ask = G.caption = null; G.snow = 0; G.sis.hurt = true; G.sis.lit = G.t; G.done.rocks = 1;`;
const hush = `G.lines.length = 0; G.talk = G.ask = G.caption = null; G.snow = 0; T.draw();`;
const STATES = {
  start: "", tube: `T.skip(9);`, launch: `T.act("launch"); T.skip(.7);`, cruise: `${open} T.act("helm"); G.me.command = 320; T.skip(4);`,
  face: `${open} T.skip(5.9);`, answers: `${open} T.skip(7.9);`, wick: `${open} G.me.p = [-8200, 235, 800]; G.sis.p = [-8380, 240, 850]; G.me.command = 40; T.act("helm"); T.skip(2.5); G.lines.length = 0; G.talk = null; G.snow = 0; W.flash(); T.skip(.1);`,
  ice, still: `${ice} T.act("helm"); T.skip(1); G.shield = [40, 40]; G.armour = [3, 3, 3, 3]; G.out = {}; G.mend = G.hitLine = ""; G.rocks = [[-90, 25, 420, 74, 1], [35, 95, 640, 52, 2], [95, 140, 900, 30, 3], [-330, 60, 900, 28, 0], [-320, -80, 1200, 34, 4]].map(([x, y, z, r, kind]) => { const a = G.me.yaw, c = Math.cos(a), s = Math.sin(a); return { p: [G.me.p[0] + x * c + z * s, G.me.p[1] + y, G.me.p[2] - x * s + z * c], r, kind, v: [0, 0, 0], turn: kind * 2, spin: 0, danger: false }; }); ${hush}`, scan: `${ice} T.act("scan"); G.sis.p = [G.me.p[0] - 34, G.me.p[1] + 4, G.me.p[2] - 105]; G.sis.v = [.5, .2, -.8]; G.lock = 1; ${hush}`, hit: `${ice} T.until((g) => g.phase === "blind"); T.skip(.3);`, blind: `${ice} T.until((g) => g.phase === "blind"); T.skip(2.4);`,
  choose: `${ice} T.until((g) => g.phase === "blind"); G.sis.sees = true; T.until((g) => g.ask); T.act("answer1"); T.until((g) => !g.talk && !g.lines.length && !g.snow); T.skip(.5);`,
  oake: `${home} W.choose("short"); T.until((g) => g.talk && g.talk.who === "oake"); T.skip(1);`, agnes: `${home} W.choose("short"); G.t += 6; T.until((g) => g.ask); T.act("answer1"); T.until((g) => g.talk && g.talk.who === "agnes"); T.skip(.9);`,
  lead: `${home} W.choose("short"); G.me.command = 180; T.act("helm"); T.skip(3); T.act("scan"); T.skip(1.2); W.flash(); T.skip(.06);`, orders: `${home} W.choose("short"); T.skip(1); T.act("link"); T.skip(.2); T.act("answer0"); T.skip(.7);`,
  deck: `${home} W.choose("short"); G.told = true; G.me.p = [-820, 34, -770]; G.sis.p = [-640, 20, -640]; G.sis.v = [.72, 0, .69]; G.me.yaw = .815; G.rocks = []; G.me.speed = G.me.command = 100; T.skip(.4); G.lines.length = 0; G.talk = null; G.snow = 0; T.skip(1);`,
  damage: `${ice} G.out = { radar: true, helm: true }; G.mend = "radar"; G.mended = .45; G.hitLine = "RADAR OUT"; G.shield = [12, 34]; G.armour = [1, 3, 0, 3]; T.draw();`,
  door: `${home} W.choose("short"); G.phase = "deck"; G.from = [-2400, 0, -2400]; G.me.p = [-60, 0, -60]; G.sis.p = [-40, 0, -40]; G.told = true; G.answers = { kettle: 0, seen: 1, engines: 0, piano: 0 }; G.look = G.found = true; G.me.speed = G.me.command = 100; T.skip(1);`, log: `T.skip(5);`,
};
STATES.log = `${STATES.door} T.skip(8);`;
const SHOTS = [["s1_nav", "steam_ss8_nav.jpg", "still"], ["s1_lock", "steam_ss2_locked.jpg", "scan"], ["s1_tube", "trailer_21.0_tube.png", "tube"], ["s2_damage", "steam_ss4_red_damage.jpg", "damage"], ["s3_face", "wol_0305_face.png", "face"], ["s3_orders", "wol_0427_orders.png", "orders"], ["s3_list", "wol_0426_list.png", "list"], ["s3_snow", "wol_0560_snow.png", "snow"], ["s3_home", "wol_0574_home.png", "nest"], ["s5_chart", "wol_0576_map.png", "choose"], ["s5_empty", "wol_0576_map_empty.png", "opening"]];
STATES.snow = `${open} T.skip(3); ${hush} G.snow = .4; T.draw();`; STATES.list = `${open} T.skip(2); ${hush} T.act("link"); T.skip(.7);`; STATES.nest = `${STATES.deck.replace(/T.skip\(1\);$/, "")} ${hush}`; STATES.opening = `${open} T.act("chart");`;

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open: go, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    const shot = async (name) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    const to = async (state) => { await go("/wing-commander/"); await run(`(() => { const T = TERNLINE; T.freeze(); let W = T.W, G = T.G; ${STATES[state]} T.draw(); return 1; })()`); };
    if (rest.includes("--play")) return play(rest[rest.indexOf("--play") + 1] || "short");
    if (rest.includes("--compare")) {
      await size(1440, 900);
      for (const [name, frame, state] of SHOTS) {
        await to(state);
        const data = await run(`(async () => {
          const image = new Image(); image.src = "../refs/wing-commander/${frame}"; await image.decode(); const w = 960, h = 720, c = document.createElement("canvas"); c.width = w * 2 + 12; c.height = h; const x = c.getContext("2d"); x.fillStyle = "#777"; x.fillRect(0, 0, c.width, h); x.imageSmoothingEnabled = image.naturalWidth > 700;
          const side = image.naturalWidth > 700 ? (image.naturalWidth - image.naturalHeight * 4 / 3) / 2 : 0; x.drawImage(image, side, 0, image.naturalWidth - side * 2, image.naturalHeight, 0, 0, w, h); x.imageSmoothingEnabled = false; x.drawImage(document.getElementById("view"), w + 12, 0, w, h); return c.toDataURL("image/webp", .9); })()`);
        fs.writeFileSync(path.join(out, `compare_${name}.webp`), Buffer.from(data.split(",")[1], "base64")); console.log(name, ...problems.splice(0));
      }
      return;
    }
    for (const name of rest.length ? rest : [...Object.keys(STATES), ...["start", "answers", "choose", "lead", "log"].map((s) => "narrow_" + s)]) { const small = name.startsWith("narrow_"); await size(small ? 360 : 1440, small ? 740 : 900); await to(name.replace("narrow_", "")); await sleep(60); await shot(name); console.log(name, "sideways", await run("document.documentElement.scrollWidth - innerWidth"), "tall", await run("document.documentElement.scrollHeight - innerHeight"), ...problems.splice(0)); }

    /* A first visit. It reads the sentence below the picture and presses real keys. */
    async function play(way) {
      const VK = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Enter: 13, Tab: 9 }, t0 = Date.now(); let keys = 0; await size(1440, 900); await go("/wing-commander/");
      const key = async (k, long = 30) => { keys++; const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await sleep(long); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
      const see = () => run(`({ now: document.getElementById("now").textContent, heard: document.getElementById("heard").textContent, answers: [...document.querySelectorAll("#answers button")].map((b) => b.textContent), speed: TERNLINE.G.me.speed, command: TERNLINE.G.me.command, auto: TERNLINE.G.auto, phase: TERNLINE.G.phase, screen: TERNLINE.screen, frames: TERNLINE.frames, focus: document.activeElement.id || document.activeElement.dataset.do || document.activeElement.tagName })`);
      let was = "", heard = "", flashed = 0, asked = 0; const log = (...a) => console.log(String(((Date.now() - t0) / 1000).toFixed(1)).padStart(6), ...a);
      for (; Date.now() - t0 < 600e3; await sleep(180)) {
        const s = await see(), since = (Date.now() - flashed) / 1000, set = async (v) => { if (Math.abs(s.command - v) >= 20) await key(s.command > v ? "s" : "w"); };
        if (s.now.replace(/\d+/g, "") !== was) { was = s.now.replace(/\d+/g, ""); log("[" + s.phase + "]", s.now); } if (s.heard && s.heard !== heard) { heard = s.heard; log("   ", heard); }
        if (s.phase === "end") { if (s.screen === "page") break; continue; }
        if (/Leave the tube/.test(s.now)) { await sleep(6500); await shot("play_tube"); await key("Enter"); continue; }
        if (/Choose the way/.test(s.now) && s.screen === "chart") { await sleep(1500); await shot("play_chart"); await key(way === "long" ? "2" : "1"); continue; }
        if (s.answers.length && !/Choose/.test(s.now)) { if (!asked) { asked = Date.now(); await shot("play_ask_" + s.phase); } else if (Date.now() - asked > 1800) { log("    >", s.answers[0]); await key("1"); asked = 0; } } else asked = 0;
        if (/A turns for you/.test(s.now) && !s.auto || /Turn to him/.test(s.now) && !s.auto) await key("a");
        if (/Fly to WICK/.test(s.now)) await set(320); else if (/keep WICK/.test(s.now)) { await set(40); if (since > 1.1) { flashed = Date.now(); await key("f"); } } else if (/TALLOW/.test(s.now)) await set(300); else if (/cannot see|lost your light/.test(s.now)) { await set(60); if (since > 1.6) { flashed = Date.now(); await key("f"); } } else if (/Lead Siskin/.test(s.now)) { await set(180); if (since > 7) { flashed = Date.now(); await key("f"); await shot("play_lead"); } } else if (/^Stop|Hold still|engine is off/.test(s.now)) await set(0); else if (/Flash along/.test(s.now)) { await set(0); if (since > 1.2) { flashed = Date.now(); await key("f"); } } else if (/Fly in/.test(s.now)) { await set(120); if (since > 6) { flashed = Date.now(); await key("f"); await shot("play_deck"); } }
      }
      await sleep(400); await shot("play_log"); const s = await see(); log(s.phase, "keys", keys, "pictures a second", (s.frames / ((Date.now() - t0) / 1000)).toFixed(1), ...problems); console.log((await run("TERNLINE.W.report()")).map((r) => r[0]).join("\n")); if (s.phase !== "end" || problems.length) process.exitCode = 1;
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
